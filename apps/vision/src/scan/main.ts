import { parsePuzzle } from "ricochet-robots-core";
import { HtmlBoard, SolutionPlayer, stepsOf, type MoveStep } from "ricochet-robots-board";
import "ricochet-robots-board/board.css";
import "ricochet-robots-board/player.css";
import type { SolveRequest, SolveResponse } from "ricochet-robots-solver/protocol";
import {
  boardMirrors,
  boardTargets,
  detectBoardCorners,
  locateTarget,
  parseBoardWithQuarters,
  rectify,
  warp,
  type BoardTarget,
  type CenterSymbol,
  type Point,
} from "../cv/index";
import { CornerPicker } from "../ui/cornerPicker";
import type { RobotColor } from "../solver/boardState";

const WORK_SIZE = 800;

const picker = document.querySelector<HTMLInputElement>("#photo")!;
const showPhoto = document.querySelector<HTMLInputElement>("#show-photo")!;
const status = document.querySelector<HTMLParagraphElement>("#status")!;
const photoCanvas = document.querySelector<HTMLCanvasElement>("#photo-canvas")!;
const boardHost = document.querySelector<HTMLElement>("#board-host")!;
const playerHost = document.querySelector<HTMLElement>("#player")!;
const result = document.querySelector<HTMLElement>("#result")!;

interface Scan {
  image: ImageData;
  board: HtmlBoard;
  player: SolutionPlayer;
  targets: BoardTarget[];
  chosen: number;
  puzzle: Record<string, unknown>;
}

let current: Scan | null = null;
let corners: CornerPicker | null = null;
let photoSource: ImageData | null = null;
let timer = 0;

picker.addEventListener("change", () => {
  const file = picker.files?.[0];
  if (file) void loadPhoto(file);
});

/** A screenshot on the clipboard goes through the same path as a chosen file. */
document.addEventListener("paste", (event) => {
  const item = [...(event.clipboardData?.items ?? [])].find((entry) => entry.type.startsWith("image/"));
  const file = item?.getAsFile();
  if (!file) return;
  event.preventDefault();
  void loadPhoto(file);
});

async function loadPhoto(file: File): Promise<void> {
  status.textContent = "reading the photo…";
  clearScan();
  try {
    photoSource = await decode(file);
    const url = URL.createObjectURL(file);
    const image = new Image();
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error("that file is not an image"));
      image.src = url;
    });
    photoCanvas.hidden = false;
    corners?.destroy();
    const auto = detectBoardCorners(photoSource) ?? inset(photoSource.width, photoSource.height);
    corners = new CornerPicker(photoCanvas, image, auto, onCornersMoved);
    scan(auto);
  } catch (error) {
    status.textContent = `failed: ${error instanceof Error ? error.message : String(error)}`;
  }
}

function onCornersMoved(): void {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    if (corners) scan(corners.corners);
  }, 250);
}

/** The same pipeline the server runs, on pixels the browser already has. */
function scan(quad: Point[]): void {
  if (!photoSource) return;
  status.textContent = "looking for the board…";
  const warped = warp(photoSource, quad, WORK_SIZE);
  const rough = parseBoardWithQuarters(warped);
  const even = rectify(warped, rough.grid);
  const parsed = parseBoardWithQuarters(even);

  const targets = boardTargets(parsed.quarters);
  const symbol: CenterSymbol | null = parsed.centerSymbol;
  const found = locateTarget(parsed.quarters, colourOf(symbol), symbol?.shape ?? "vortex");
  const chosen = targets.findIndex((one) => one.label === found?.label && same(one.cell, found?.cell));
  const at = Math.max(0, chosen);

  clearScan();
  const view = boardOf(parsed, even);
  const player = new SolutionPlayer(playerHost, view, () => view.getRobots());

  view.onTargetPick = (index) => choose(index);
  playerHost.hidden = true;
  current = { image: photoSource, board: view, player, targets, chosen: at, puzzle: puzzleOf(parsed, targets[at]) };

  view.setShowPhoto(showPhoto.checked);
  view.setShowCoords(false);
  view.setTargets(
    targets.map((mark) => ({ ...mark, shape: mark.label === "vortex" ? "vortex" : mark.label.split(" ")[1] })),
    true,
  );
  view.setTarget(targets[at].cell, targets[at].colour);

  const robots = Object.values(parsed.board.robots).filter(Boolean).length;
  status.textContent = `board found · ${robots} of 5 robots · ${targets[at].label} · solving…`;
  solve();
}

function choose(index: number): void {
  if (!current) return;
  const target = current.targets[index];
  current.chosen = index;
  current.puzzle = puzzleOfFrom(current.puzzle, target);
  current.board.setTarget(target.cell, target.colour);
  status.textContent = `target ${target.label} at ${target.cell.x}, ${target.cell.y} · solving…`;
  playerHost.hidden = true;
  result.replaceChildren();
  solve();
}

function solve(): void {
  if (!current) return;
  void ask({ type: "solve", puzzle: current.puzzle }).then((response) => {
    if (current) render(response);
  });
}

function render(response: SolveResponse): void {
  if (!current) return;
  if (!response.ok) {
    status.textContent = `solve failed: ${response.error}`;
    return;
  }
  const { answer } = response;
  const { solver, depth, moves, verdict, complete, unsupported } = answer;
  if (unsupported || depth < 0) {
    status.textContent = unsupported ?? "no answer";
    return;
  }

  const target = current.targets[current.chosen];
  status.textContent = `${verdict.legal ? "legal" : "not legal"}${verdict.reason ? ` — ${verdict.reason}` : ""}`;
  const rows: Array<[string, string]> = [
    ["target", `${target.label} at ${target.cell.x}, ${target.cell.y}`],
    ["depth", `${depth} moves${complete ? ", proven optimal" : ", a bound"}`],
    ["engine", `${solver.name} · ${solver.author} · ${solver.licence}`],
    ["time", `${Math.round(answer.timeMs ?? 0)} ms`],
  ];
  const table = document.createElement("table");
  for (const [key, value] of rows) {
    const row = table.insertRow();
    row.insertCell().textContent = key;
    row.insertCell().textContent = value;
  }
  result.replaceChildren(table);

  if (moves?.length) {
    playerHost.hidden = false;
    current.player.setSolution({
      moves: moves.length,
      steps: stepsOf(parsePuzzle(current.puzzle), moves) as MoveStep[],
    });
  }
}

function boardOf(parsed: ReturnType<typeof parseBoardWithQuarters>, photo: ImageData): HtmlBoard {
  const board = new HtmlBoard(boardHost, () => undefined, undefined, undefined, 16);
  board.setRobots(photo, {
    hWalls: parsed.board.hWalls,
    vWalls: parsed.board.vWalls,
    robots: parsed.board.robots,
  });
  board.setMirrors(
    [...boardMirrors(parsed.quarters).values()].map((mirror) => ({
      x: mirror.cell.x,
      y: mirror.cell.y,
      left: mirror.left,
      colour: mirror.colour as RobotColor,
    })),
  );
  return board;
}

function puzzleOf(parsed: ReturnType<typeof parseBoardWithQuarters>, target: BoardTarget): Record<string, unknown> {
  return {
    id: "photo",
    width: 16,
    height: 16,
    hWalls: Array.from(parsed.board.hWalls),
    vWalls: Array.from(parsed.board.vWalls),
    robots: Object.fromEntries(
      Object.entries(parsed.board.robots)
        .filter(([, cell]) => cell !== null)
        .map(([colour, cell]) => [colour, [cell!.x, cell!.y]]),
    ),
    mirrors: [...boardMirrors(parsed.quarters).values()].map((mirror) => ({
      cell: [mirror.cell.x, mirror.cell.y],
      lean: mirror.left ? "left" : "right",
      robot: mirror.colour,
    })),
    target: { robot: target.colour === "any" ? null : target.colour, cell: [target.cell.x, target.cell.y] },
  };
}

/** Swaps only the target, which is all a pick changes. */
function puzzleOfFrom(puzzle: Record<string, unknown>, target: BoardTarget): Record<string, unknown> {
  return {
    ...puzzle,
    target: { robot: target.colour === "any" ? null : target.colour, cell: [target.cell.x, target.cell.y] },
  };
}

function clearScan(): void {
  current?.player.destroy();
  current?.board.destroy();
  current = null;
  boardHost.replaceChildren();
  playerHost.hidden = true;
  result.replaceChildren();
}

function colourOf(symbol: CenterSymbol | null): RobotColor | "any" {
  if (!symbol) return "any";
  return symbol.color === "vortex" ? "any" : symbol.color;
}

function same(a: { x: number; y: number } | undefined, b: { x: number; y: number } | null | undefined): boolean {
  return Boolean(a && b && a.x === b.x && a.y === b.y);
}

function inset(width: number, height: number): Point[] {
  const margin = 0.06;
  return [
    { x: width * margin, y: height * margin },
    { x: width * (1 - margin), y: height * margin },
    { x: width * (1 - margin), y: height * (1 - margin) },
    { x: width * margin, y: height * (1 - margin) },
  ];
}

async function decode(file: File): Promise<ImageData> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext("2d")!;
  context.drawImage(bitmap, 0, 0);
  return context.getImageData(0, 0, bitmap.width, bitmap.height);
}

showPhoto.addEventListener("change", () => current?.board.setShowPhoto(showPhoto.checked));

const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
const waiting = new Map<string, (response: SolveResponse) => void>();
let nextId = 0;

worker.onmessage = (event: MessageEvent<SolveResponse>) => {
  const resolve = event.data.id === undefined ? undefined : waiting.get(event.data.id);
  if (!resolve) return;
  waiting.delete(event.data.id!);
  resolve(event.data);
};

function ask(request: Omit<SolveRequest, "id">): Promise<SolveResponse> {
  const id = String(++nextId);
  return new Promise((resolve) => {
    waiting.set(id, resolve);
    worker.postMessage({ ...request, id });
  });
}
