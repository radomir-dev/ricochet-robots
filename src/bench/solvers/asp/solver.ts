import { GridSolver } from "../gridsolver";
import { solveAsp } from "./search";
import type { Capabilities, SolveOptions } from "../../../adapters/index.js";
import type { GridMirror } from "../convert";

/**
 * Answer Set Programming, after Gebser, Obermeier and Schaub's *Ricochet Robots: A Transverse
 * ASP Benchmark*: one fixed horizon per call, raised until clingo finds a plan, so the plan it
 * returns is optimal. The tool is `clingo` on PATH, or whatever `RRB_CLINGO` names
 * (`python3 -m clingo` works for the pip build, which ships no script).
 */
export class AspSolver extends GridSolver {
  readonly name = "clingo-asp";
  readonly abstract =
    "The rules of the game are written as logic (answer set programming) and handed to the clingo solver, after the Gebser, Obermeier and Schaub Ricochet Robots benchmark. The encoding is fixed to a number of moves; the solver is called with one move, two, three and so on until a plan exists, so the plan it returns is a shortest one. Mirrors are supported; the lower-bound pruning is switched off on boards that have them.";
  readonly summary =
    "Describes the rules as logic and lets a general-purpose solver find a plan, one move count at a time.";
  readonly capabilities: Capabilities = { mirrors: "any" };

  protected async search(puzzle: Parameters<typeof solveAsp>[0], options: SolveOptions, mirrors: GridMirror[]) {
    const result = await solveAsp(puzzle, { timeoutMs: options.timeLimitMs, mirrors });
    return { moves: result.moves, optimal: result.optimal, detail: result.detail };
  }
}
