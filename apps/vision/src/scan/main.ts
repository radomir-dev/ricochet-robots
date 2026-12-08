import { parsePuzzle } from "ricochet-robots-core";
import { mountPuzzle, stepsOf, type MountedPuzzle } from "ricochet-robots-board";
import "ricochet-robots-board/board.css";
import "ricochet-robots-board/player.css";
import type { SolveRequest, SolveResponse } from "ricochet-robots-solver/protocol";
import { parseBoardWithQuarters } from "../cv/boardParser";
import { detectBoardCorners } from "../cv/corners";
import { warp, type Point } from "../cv/homography";
import { boardMirrors } from "../cv/mirrorPath";
import { rectify } from "../cv/rectify";
import { boardTargets, locateTarget, type BoardTarget } from "../cv/shareLink";
import type { CenterSymbol } from "../cv/centerSymbol";
import type { RobotColor } from "../solver/boardState";

const WORK_SIZE = 800;

const picker = document.querySelector<HTMLInputElement>("#photo")!;
const status = document.querySelector<HTMLParagraphElement>("#status")!;
const boardHost = document.querySelector<HTMLElement>("#board-host")!;
const playerHost = document.querySelector<HTMLElement>("#player")!;
const result = document.querySelector<HTMLElement>("#result")!;

let mounted: MountedPuzzle | null = null;

picker.addEventListener("change", async () => {
  const file = picker.files?.[0];
  if (!file) return;
  status.textContent = "reading the photo…";
  result.replaceChildren();
  clearBoard();
  try {
    const image = await decode(file);
    status.textContent = "looking for the board…";
    const scan = read(image);
    if (!scan) {
      status.textContent = "no board found — try a photo of the whole board from above";
      return;
    }
    const robots = Object.values(scan.board.robots).filter(Boolean).length;
    const puzzle = parsePuzzle(scan.puzzle as unknown);
    mounted = mountPuzzle(boardHost, playerHost, puzzle);
    status.textContent = `board found · ${robots} of 5 robots · ${scan.target.label} · solving…`;
    const answer = await ask({ type: "solve", puzzle });
    render(puzzle, scan.target, robots, answer);
  } catch (error) {
    status.textContent = `failed: ${error instanceof Error ? error.message : String(error)}`;
  }
});

/** The same pipeline the server runs, minus the file: the browser already has the pixels. */
function read(image: ImageData) {
  const corners = detectBoardCorners(image) ?? inset(image.width, image.height);
  const warped = warp(image, corners, WORK_SIZE);
  const rough = parseBoardWithQuarters(warped);
  const even = rectify(warped, rough.grid);
  const parsed = parseBoardWithQuarters(even);

  const targets = boardTargets(parsed.quarters);
  const symbol = parsed.centerSymbol;
  const found = locateTarget(parsed.quarters, colourOf(symbol), symbol?.shape ?? "vortex");
  const target = targets.find((one) => one.label === found?.label && same(one, found)) ?? targets[0];

  const puzzle = {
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

  return { board: parsed.board, target, puzzle };
}

function same(a: BoardTarget, b: BoardTarget | null): boolean {
  return Boolean(b && a.cell.x === b.cell.x && a.cell.y === b.cell.y);
}

function colourOf(symbol: CenterSymbol | null): RobotColor | "any" {
  if (!symbol) return "any";
  return symbol.color === "vortex" ? "any" : symbol.color;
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

function clearBoard(): void {
  mounted?.player.destroy();
  mounted?.board.destroy();
  mounted = null;
  boardHost.replaceChildren();
  playerHost.hidden = true;
}

function render(puzzle: ReturnType<typeof parsePuzzle>, target: BoardTarget, robots: number, response: SolveResponse): void {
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

  status.textContent = `${verdict.legal ? "legal" : "not legal"}${verdict.reason ? ` — ${verdict.reason}` : ""}`;
  const rows: Array<[string, string]> = [
    ["target", `${target.label} at ${target.cell.x}, ${target.cell.y}`],
    ["robots", `${robots} of 5 read from the photo`],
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

  if (moves?.length && mounted) {
    playerHost.hidden = false;
    mounted.player.setSolution({ moves: moves.length, steps: stepsOf(puzzle, moves) });
  }
}
