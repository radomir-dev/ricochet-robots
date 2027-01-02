import { parsePuzzle, replay, type Puzzle, type Robots } from "../../core/index.js";
import { puzzleOf } from "../browser/puzzle";
import type { BoardTarget } from "../cv/index.js";
import type { Board, RobotColor } from "../solver/boardState";
import type { SolveRequest } from "./boardRequest";
import { parseBoardRequest } from "./boardRequest";
import { solveBoard } from "./solve";
import type { GameBoard } from "./tournamentBoard";
import type { InternalResult, RoundSummary, Snapshot } from "./tournamentTypes";

const ROBOT_ORDER: RobotColor[] = ["black", "red", "green", "yellow", "blue"];
const DEFAULT_TIMEOUT_MS = 60_000;
const WALL_ALL = 0xffff;

export async function playRound(
  participants: Snapshot["participants"],
  timerSeconds: number,
  board: GameBoard,
  target: BoardTarget,
  game: number,
  round: number,
  cancelled: () => boolean,
): Promise<{ summary: RoundSummary | null; winner: InternalResult | null }> {
  const puzzle = corePuzzle(board, target);
  const results: InternalResult[] = [];
  let deadline: number | null = null;

  for (const bot of participants) {
    if (cancelled()) return { summary: null, winner: null };
    const remaining = deadline === null ? DEFAULT_TIMEOUT_MS : deadline - performance.now();
    if (remaining <= 0) {
      results.push({ solver: bot.id, outcome: "skipped", note: "time limit after first solution" });
      continue;
    }
    const result = await runBot(bot.id, board, target, Math.max(1, Math.floor(remaining)), puzzle);
    if (cancelled()) return { summary: null, winner: null };
    results.push(result);
    if (result.outcome === "ok" && deadline === null) deadline = performance.now() + timerSeconds * 1000;
  }

  const winner = chooseWinner(results);
  return {
    winner,
    summary: {
      game,
      round,
      rounds: board.targets.length,
      target: { label: target.label, colour: String(target.colour), cell: target.cell },
      winner: winner?.solver ?? null,
      depth: winner?.depth ?? null,
      timeMs: winner?.timeMs ?? null,
      results: results.map(({ end: _end, ...result }) => result),
    },
  };
}

export function chooseWinner<T extends { outcome: string; depth?: number; timeMs?: number }>(
  results: readonly T[],
): T | null {
  const legal = results.filter((result) => result.outcome === "ok" && typeof result.depth === "number");
  if (legal.length === 0) return null;
  return legal.reduce((best, entry) => {
    const betterDepth = entry.depth! < best.depth!;
    const sameDepth = entry.depth === best.depth;
    const faster = (entry.timeMs ?? Infinity) < (best.timeMs ?? Infinity);
    return betterDepth || (sameDepth && faster) ? entry : best;
  });
}

async function runBot(
  solver: string,
  board: GameBoard,
  target: BoardTarget,
  timeLimitMs: number,
  puzzle: Puzzle,
): Promise<InternalResult> {
  try {
    const result = (await solveBoard(requestFor(board, target, solver, timeLimitMs))) as {
      missing?: boolean;
      solution?: { steps?: Array<{ robot: number; direction: string }> } | null;
      timeMs?: number;
      adapted?: boolean;
      unsupported?: string;
      error?: string;
      complete?: boolean;
    };
    if (result.error) return failure(solver, result.error);
    if (result.unsupported) return { solver, outcome: "unsupported", note: result.unsupported };
    if (result.missing) return { solver, outcome: "no-solution", note: "missing robots" };
    if (!result.solution?.steps) {
      return {
        solver,
        outcome: "no-solution",
        note: result.complete === false ? "no solution within limit" : "no solution",
      };
    }
    const moves = result.solution.steps.map((step) => ({
      robot: ROBOT_ORDER[step.robot],
      dir: step.direction as "N" | "E" | "S" | "W",
    }));
    const played = replay(puzzle, moves);
    if (!played.verdict.legal) return { solver, outcome: "illegal", note: played.verdict.reason };
    return {
      solver,
      outcome: "ok",
      depth: moves.length,
      timeMs: typeof result.timeMs === "number" ? result.timeMs : undefined,
      adapted: Boolean(result.adapted),
      end: played.robots,
    };
  } catch (error) {
    return failure(solver, error instanceof Error ? error.message : String(error));
  }
}

function failure(solver: string, note: string): InternalResult {
  const timeout = /no answer within|timeout|timed out|time limit/i.test(note);
  return { solver, outcome: timeout ? "timeout" : "error", note };
}

function requestFor(board: GameBoard, target: BoardTarget, solver?: string, timeLimitMs?: number): SolveRequest {
  return {
    board: { hWalls: board.hWalls, vWalls: board.vWalls, robots: board.robots },
    quarters: board.quarters.map((quarter) => ({ id: quarter.id, color: quarter.color })),
    target,
    solver,
    timeLimitMs,
  };
}

function corePuzzle(board: GameBoard, target: BoardTarget): Puzzle {
  const parsed = parseBoardRequest(requestFor(board, target));
  return parsePuzzle(
    puzzleOf({ board: parsed.board, quarters: parsed.quarters, target: parsed.chosen }, parsed.quarters),
  );
}

export function mergeRobots(current: Board["robots"], end: Robots | undefined): Board["robots"] {
  if (!end) return current;
  const next = { ...current };
  for (const colour of ROBOT_ORDER) {
    const cell = end[colour];
    if (cell) next[colour] = { x: cell.x, y: cell.y };
  }
  return next;
}

export async function warmUp(participants: Snapshot["participants"]): Promise<void> {
  for (const bot of participants) {
    try {
      await solveBoard({ ...warmRequest(bot.id), timeLimitMs: 10_000 });
    } catch {
      /* warm-up failure is not a tournament result */
    }
  }
}

function warmRequest(solver: string): SolveRequest {
  const hWalls = Array.from({ length: 17 }, () => 0);
  const vWalls = Array.from({ length: 17 }, () => 0);
  hWalls[0] = WALL_ALL;
  hWalls[16] = WALL_ALL;
  vWalls[0] = WALL_ALL;
  vWalls[16] = WALL_ALL;
  vWalls[2] = 1;
  return {
    board: {
      hWalls,
      vWalls,
      robots: {
        black: { x: 5, y: 5 },
        red: { x: 0, y: 0 },
        green: { x: 14, y: 14 },
        yellow: { x: 15, y: 15 },
        blue: { x: 13, y: 13 },
      },
    },
    quarters: [],
    target: { cell: { x: 1, y: 0 }, colour: "red", label: "red target" },
    solver,
  };
}

export async function yieldToEventLoop(): Promise<void> {
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
}
