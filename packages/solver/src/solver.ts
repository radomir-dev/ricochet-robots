import type { Move, Puzzle } from "ricochet-robots-core";

export interface SolveOptions {
  /** Stop once this many states have been visited. */
  maxStates?: number;
  /** Stop once this many milliseconds have passed. */
  timeLimitMs?: number;
}

/** Who answered, so a caller can show the credit rather than just the number. */
export interface SolverCredit {
  name: string;
  version: string;
  author: string;
  licence: string;
  url: string;
  /** True when the engine came from someone else's repository. */
  ported: boolean;
}

export interface SolveResult {
  solver: SolverCredit;
  /** Number of moves, or -1 when no solution was found or the board was declined. */
  depth: number;
  moves: Move[] | null;
  /** Whether the depth is a proven optimum. Heuristics report false. */
  complete: boolean;
  states?: number;
  timeMs?: number;
  /** Set when the engine cannot represent this board at all. */
  unsupported?: string;
}

export interface Solver {
  readonly credit: SolverCredit;
  /** Cheap enough to call per board; the portfolio uses it to choose engines. */
  accepts(puzzle: Puzzle): boolean;
  solve(puzzle: Puzzle, options?: SolveOptions): Promise<SolveResult>;
}
