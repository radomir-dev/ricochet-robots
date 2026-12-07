import { CATALOGUE, credits as listCredits, entryNamed } from "./catalogue.js";
import type { SolveRequest, SolveResponse } from "./protocol.js";
import type { Puzzle } from "ricochet-robots-core";
import { parsePuzzle } from "ricochet-robots-core";
import { replay, type Verdict } from "ricochet-robots-core";
import type { SolveOptions, SolveResult } from "./solver.js";

/** An answer that has already been replayed against the board by this package. */
export interface Answer extends SolveResult {
  verdict: Verdict;
  /** Engines that were skipped for this board, and why. */
  skipped: { solver: string; reason: string }[];
}

/**
 * Solves a board with the best engine that can represent it, and replays the answer before
 * returning it. The engine that actually answered is named in `solver`.
 */
export async function solve(puzzle: unknown, options: SolveOptions = {}): Promise<Answer> {
  const board = parsePuzzle(puzzle);
  const skipped: Answer["skipped"] = [];

  for (const entry of CATALOGUE) {
    if (!entry.accepts(board)) {
      skipped.push({ solver: entry.name, reason: "cannot represent this board" });
      continue;
    }

    const result = await (await entry.load()).solve(board, options);
    if (result.unsupported) {
      skipped.push({ solver: entry.name, reason: result.unsupported });
      continue;
    }
    return answer(board, result, skipped);
  }

  return {
    solver: { name: "none", version: "0", author: "—", licence: "—", url: "—", ported: false },
    depth: -1,
    moves: null,
    complete: false,
    unsupported: "no engine in the catalogue can represent this board",
    verdict: { legal: false, reason: "no engine could answer" },
    skipped,
  };
}

/** Solves with one named engine, bypassing the choice, for comparing them. */
export async function solveWith(name: string, puzzle: unknown, options: SolveOptions = {}): Promise<Answer> {
  const board = parsePuzzle(puzzle);
  const entry = entryNamed(name);
  if (!entry.accepts(board)) {
    return {
      solver: entry.credit,
      depth: -1,
      moves: null,
      complete: false,
      unsupported: "cannot represent this board",
      verdict: { legal: false, reason: "engine cannot represent this board" },
      skipped: [],
    };
  }

  return answer(board, await (await entry.load()).solve(board, options), []);
}

function answer(board: Puzzle, result: SolveResult, skipped: Answer["skipped"]): Answer {
  if (result.moves === null) {
    return { ...result, verdict: { legal: false, reason: "no move list to replay" }, skipped };
  }

  const { verdict } = replay(board, result.moves);
  return { ...result, verdict, skipped };
}

export { credits, type CatalogueEntry } from "./catalogue.js";
export {
  DIRECTIONS,
  ROBOT_COLORS,
  hasWall,
  isSolved,
  legalMoves,
  mirrorAt,
  parsePuzzle,
  replay,
  robotAt,
  sameCell,
  slide,
  step,
  trajectory,
  type Cell,
  type Direction,
  type Mirror,
  type Move,
  type Puzzle,
  type RobotColor,
  type Robots,
  type Target,
  type Verdict,
} from "ricochet-robots-core";
export type { SolveOptions, SolveResult, Solver, SolverCredit } from "./solver.js";
export type { SolveRequest, SolveResponse } from "./protocol.js";

/**
 * Runs a solve in a module worker, so a hard board cannot block the page. Browser only: in Node
 * call `solve()` directly, or use `node:worker_threads` with `./worker.js`.
 */
export async function solveInWorker(
  puzzle: unknown,
  options: SolveOptions = {},
  workerUrl: string | URL = new URL("./worker.js", import.meta.url),
): Promise<Answer> {
  if (typeof Worker === "undefined") throw new Error("solveInWorker needs a browser Worker; call solve() in Node");

  const worker = new Worker(workerUrl, { type: "module" });
  try {
    return await new Promise<Answer>((resolve, reject) => {
      worker.onmessage = (event: MessageEvent<SolveResponse>) => {
        if (event.data.ok) resolve(event.data.answer);
        else reject(new Error(event.data.error));
      };
      worker.onerror = (event) => reject(new Error(event.message || "the solver worker failed"));

      const request: SolveRequest = { type: "solve", puzzle, options };
      worker.postMessage(request);
    });
  } finally {
    worker.terminate();
  }
}
