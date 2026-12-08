/**
 * The page's worker: the recogniser and the solver, both off the main thread.
 *
 * The same code the server runs, on pixels the browser already has, so a photo never leaves
 * the machine.
 */
import { parsePuzzle } from "ricochet-robots-core";
import { stepsOf } from "ricochet-robots-board";
import {
  boardMirrors,
  boardTargets,
  detectBoardCorners,
  locateTarget,
  parseBoardWithQuarters,
  rectify,
  solverLink,
  warp,
  type BoardTarget,
  type CenterSymbol,
  type Point,
  type Quarter,
} from "../cv/index";
import { QUARTERS } from "../cv/quarters";
import type { Board, RobotColor } from "../solver/boardState";
import { CREDIT, refusal, solveWithKevin } from "./kevin";

const WORK_SIZE = 800;

export interface ScanRequest {
  type: "scan";
  id: string;
  image: { width: number; height: number; data: Uint8ClampedArray };
  corners: Point[] | null;
}

export interface SolveRequest {
  type: "solve";
  id: string;
  board: { hWalls: ArrayLike<number>; vWalls: ArrayLike<number>; robots: Board["robots"] };
  quarters: Array<{ id: string; color: string }>;
  target: BoardTarget;
}

export type Request = ScanRequest | SolveRequest;

self.onmessage = async (event: MessageEvent<Request>) => {
  const request = event.data;
  try {
    const result = request.type === "scan" ? await scan(request) : await solve(request);
    post({ type: "result", id: request.id, ok: true, result });
  } catch (error) {
    post({ type: "result", id: request.id, ok: false, error: error instanceof Error ? error.message : String(error) });
  }
};

function post(message: unknown): void {
  (self as unknown as { postMessage: (message: unknown) => void }).postMessage(message);
}

async function scan(request: ScanRequest) {
  const source = { width: request.image.width, height: request.image.height, data: request.image.data, colorSpace: "srgb" } as ImageData;
  const autoCorners = detectBoardCorners(source);
  const quad = request.corners?.length === 4 ? request.corners : (autoCorners ?? inset(source.width, source.height));
  const warped = warp(source, quad, WORK_SIZE);
  const rough = parseBoardWithQuarters(warped);
  const even = rectify(warped, rough.grid);
  const parsed = parseBoardWithQuarters(even);

  // A robot cannot stand on a mirror, so one detected under a piece is a misread.
  const occupied = new Set(
    Object.values(parsed.board.robots)
      .filter((cell) => cell !== null)
      .map((cell) => `${cell!.x},${cell!.y}`),
  );
  const targets = boardTargets(parsed.quarters);
  const symbol: CenterSymbol | null = parsed.centerSymbol;
  const found = locateTarget(parsed.quarters, colourOf(symbol), symbol?.shape ?? "vortex");
  const chosen = Math.max(
    0,
    targets.findIndex((one) => one.label === found?.label && one.cell.x === found?.cell.x && one.cell.y === found?.cell.y),
  );

  return {
    corners: quad.map(({ x, y }) => ({ x: Math.round(x), y: Math.round(y) })),
    autoCorners: autoCorners?.map(({ x, y }) => ({ x: Math.round(x), y: Math.round(y) })) ?? null,
    board: {
      hWalls: Array.from(parsed.board.hWalls),
      vWalls: Array.from(parsed.board.vWalls),
      robots: parsed.board.robots,
    },
    quarters: parsed.quarters.map((quarter) => ({ id: quarter.id, color: quarter.color })),
    centerSymbol: symbol,
    centerOffset: parsed.centerOffset,
    grid: parsed.grid,
    targets,
    chosen,
    mirrors: [...boardMirrors(parsed.quarters).values()]
      .filter((mirror) => !occupied.has(`${mirror.cell.x},${mirror.cell.y}`))
      .map((mirror) => ({
        x: mirror.cell.x,
        y: mirror.cell.y,
        left: mirror.left,
        colour: mirror.colour,
      })),
    warped: { width: even.width, height: even.height, data: even.data },
  };
}

async function solve(request: SolveRequest) {
  const quarters = request.quarters
    .map((quarter) => QUARTERS.find((known) => known.id === quarter.id))
    .filter((quarter): quarter is Quarter => Boolean(quarter));
  const link = solverLink({ ...request.board, robots: request.board.robots } as never, quarters, request.target);
  const board = parsePuzzle(puzzleOf(request, quarters));

  // He is the only engine this page ships: exact, and fast enough that a long solution is no
  // reason to wait.
  const kevin = await solveWithKevin(board);
  if (!kevin) {
    const reason = refusal(board) ?? "the engine could not be loaded";
    return { link, solution: null, missing: false, answer: { refused: reason } };
  }
  return {
    link,
    solution: { moves: kevin.moves.length, steps: stepsOf(board, kevin.moves) },
    missing: false,
    answer: {
      moves: kevin.moves,
      states: kevin.states,
      timeMs: kevin.timeMs,
      complete: true,
      solver: CREDIT,
    },
  };
}

function puzzleOf(request: SolveRequest, quarters: Quarter[]) {
  const target = request.target;
  return {
    id: "photo",
    width: 16,
    height: 16,
    hWalls: Array.from(request.board.hWalls),
    vWalls: Array.from(request.board.vWalls),
    robots: Object.fromEntries(
      Object.entries(request.board.robots)
        .filter(([, cell]) => cell !== null)
        .map(([colour, cell]) => [colour, [cell!.x, cell!.y]]),
    ),
    mirrors: [...boardMirrors(quarters).values()]
      .filter((mirror) => !underRobot(request.board.robots, mirror.cell))
      .map((mirror) => ({
      cell: [mirror.cell.x, mirror.cell.y],
      lean: mirror.left ? "left" : "right",
      robot: mirror.colour,
    })),
    target: { robot: target.colour === "any" ? null : target.colour, cell: [target.cell.x, target.cell.y] },
  };
}

function underRobot(robots: Board["robots"], cell: { x: number; y: number }): boolean {
  return Object.values(robots).some((piece) => piece && piece.x === cell.x && piece.y === cell.y);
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


