import { execute } from "ricochetrobots";

export interface ReferenceSolution {
  moves: number;
  visitedStates: number;
  steps: Array<{ robot: number; direction: string }>;
}

/** His package reads its own wasm at import time, so there is nothing left to initialise. */
export async function initReference(): Promise<void> {}

/**
 * Runs Kevin Cox's solver on a compact board string. It is the reference the
 * local search is measured against: same rules, mirrors included.
 */
export async function solveWithReference(compact: string): Promise<ReferenceSolution | null> {
  await initReference();
  const response = execute({ Solve: compact }) as { Solve?: { steps?: unknown[]; visited_states?: number } };
  const solution = response.Solve;
  if (!solution?.steps) return null;
  return {
    moves: solution.steps.length,
    visitedStates: solution.visited_states ?? 0,
    steps: solution.steps as ReferenceSolution["steps"],
  };
}
