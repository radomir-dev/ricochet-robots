import { GridSolver } from "../gridsolver";
import { solvePddl } from "./search";
import type { SolveOptions } from "../../../adapters/index.js";

/**
 * The same board as a PDDL problem, planned by Fast Downward: a slide is a free `step` and a
 * paid `start-move`, so the plan cost is the number of moves. The default search is A* with the
 * CEGAR heuristic, which is optimal; `RRB_PDDL_PLANNER` points at the driver when it is not on
 * PATH (`python3 .../fast-downward.py`).
 */
export class PddlSolver extends GridSolver {
  readonly name = "pddl-fd";
  readonly abstract =
    "The board is written as a PDDL planning problem and solved by Fast Downward with A* and the CEGAR heuristic. A slide is split into free single-cell steps plus one paid start-move, so the plan cost equals the number of moves and an optimal planner returns a shortest plan. It is a general-purpose planner with no knowledge of this game, which is why it is slow.";
  readonly summary =
    "Describes the game as a planning problem and hands it to Fast Downward, a general-purpose planner.";

  protected async search(puzzle: Parameters<typeof solvePddl>[0], options: SolveOptions) {
    const result = await solvePddl(puzzle, { timeoutMs: options.timeLimitMs });
    return { moves: result.moves, optimal: result.optimal, detail: result.detail };
  }
}
