import { loadEngines, type Solver as ExternalSolver } from "ricochet-robots-adapters";
import { parsePuzzle, replay } from "ricochet-robots-core";
import { solve as solveWithPortfolio, type Answer } from "./index.js";
import type { SolveOptions, Solver, SolverCredit } from "./solver.js";

/** Engines that run as a child process. Node only: a browser cannot start them. */
export async function nodeSolvers(): Promise<Solver[]> {
  const engines = await loadEngines();
  return [...engines.values()].map(wrap);
}

/**
 * Solves with one named engine, whether it lives in this package or in an external program.
 * The answer says which one ran, and the external ones carry the credit from their manifest.
 */
export async function solveAnywhere(name: string, puzzle: unknown, options: SolveOptions = {}): Promise<Answer> {
  const board = parsePuzzle(puzzle);
  const engines = await loadEngines();
  const external = engines.get(name);

  if (!external) return solveWithPortfolio(board, options);

  const result = await external.solve(board, options);
  const verdict = result.moves === null ? { legal: false, reason: "no move list to replay" } : replay(board, result.moves).verdict;
  return { ...result, solver: creditOf(name, external), verdict, skipped: [] };
}

function wrap(external: ExternalSolver): Solver {
  return {
    credit: creditOf(external.name, external),
    accepts: () => true,
    solve: async (puzzle, options) => ({ ...(await external.solve(puzzle, options)), solver: creditOf(external.name, external) }),
  };
}

function creditOf(name: string, external: ExternalSolver): SolverCredit {
  const manifest = external as unknown as { author?: string; licence?: string; url?: string; version?: string };
  return {
    name,
    version: manifest.version ?? "0.0.0",
    author: manifest.author ?? "unknown",
    licence: manifest.licence ?? "none stated",
    url: manifest.url ?? "",
    ported: true,
  };
}
