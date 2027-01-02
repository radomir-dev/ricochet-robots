import type { Puzzle } from "../core/index.js";
import type { SolveResult } from "./solution.js";
import type { Capabilities } from "./capabilities.js";

export type { SolveResult };

export interface SolveOptions {
  /** Stop once this many distinct states have been seen. */
  maxStates?: number;
  /** Stop once this many milliseconds have been spent searching. */
  timeLimitMs?: number;
}

export interface Solver {
  readonly name: string;
  readonly version: string;
  /** What it promises to handle; anything outside is skipped before it is asked. */
  readonly capabilities?: Capabilities;
  /** A paragraph on how the solver searches. */
  readonly abstract?: string;
  /** One plain sentence on the same, short enough for a card. */
  readonly summary?: string;
  solve(puzzle: Puzzle, options?: SolveOptions): Promise<SolveResult>;
}
