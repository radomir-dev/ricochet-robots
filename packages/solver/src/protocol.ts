import { solve, solveWith, type Answer } from "./index.js";
import type { SolveOptions } from "./solver.js";

/** One line in, one line out. The same envelope is a worker message, a fetch body or a function call. */
export interface SolveRequest {
  type: "solve";
  id?: string;
  puzzle: unknown;
  options?: SolveOptions;
  /** Leave out to let the portfolio choose. */
  solver?: string;
}

export type SolveResponse =
  | { type: "result"; id?: string; ok: true; answer: Answer }
  | { type: "result"; id?: string; ok: false; error: string };

export async function handle(request: SolveRequest): Promise<SolveResponse> {
  try {
    if (request?.type !== "solve") throw new Error(`expected type "solve", got ${JSON.stringify(request?.type)}`);
    const answer = request.solver
      ? await solveWith(request.solver, request.puzzle, request.options)
      : await solve(request.puzzle, request.options);
    return { type: "result", id: request.id, ok: true, answer };
  } catch (error) {
    return { type: "result", id: request?.id, ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}
