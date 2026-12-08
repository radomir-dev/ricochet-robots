import { ROBOT_COLORS, type Move, type Puzzle, type Robots } from "ricochet-robots-core";
import { isSolved, legalMoves, slide } from "ricochet-robots-core";
import type { SolveOptions, SolveResult, Solver, SolverCredit } from "../solver.js";

const DEFAULT_MAX_STATES = 200_000;

export const NAIVE: SolverCredit = {
  name: "naive-bfs",
  version: "0.1.0",
  author: "Radomir",
  licence: "MIT",
  url: "https://github.com/radomir-dev/ricochet-robots/tree/main/packages/solver",
  ported: false,
};

/**
 * Plain breadth-first search over every arrangement of the robots. Slow and memory-hungry, but
 * exhaustive: whatever depth it reports when it finishes is the optimum.
 */
export const naive: Solver = {
  credit: NAIVE,

  accepts() {
    return true;
  },

  async solve(puzzle: Puzzle, options: SolveOptions = {}): Promise<SolveResult> {
    const started = performance.now();
    const maxStates = options.maxStates ?? DEFAULT_MAX_STATES;
    const deadline = options.timeLimitMs === undefined ? Infinity : started + options.timeLimitMs;
    const elapsed = () => performance.now() - started;

    const root = { ...puzzle.robots };
    if (isSolved(puzzle, root)) return { solver: NAIVE, depth: 0, moves: [], complete: true, states: 1, timeMs: elapsed() };

    const seen = new Set([key(root)]);
    const states: Robots[] = [root];
    const parents: number[] = [-1];
    const moves: (Move | null)[] = [null];
    const depths: number[] = [0];

    for (let head = 0; head < states.length; head++) {
      if (seen.size > maxStates || performance.now() > deadline) {
        return { solver: NAIVE, depth: -1, moves: null, complete: false, states: seen.size, timeMs: elapsed() };
      }

      for (const move of legalMoves(puzzle, states[head])) {
        const to = slide(puzzle, states[head], move.robot, move.dir);
        if (!to) continue;

        const next: Robots = { ...states[head], [move.robot]: to };
        const id = key(next);
        if (seen.has(id)) continue;
        seen.add(id);

        states.push(next);
        parents.push(head);
        moves.push(move);
        depths.push(depths[head] + 1);

        if (isSolved(puzzle, next)) {
          const last = states.length - 1;
          return {
            solver: NAIVE,
            depth: depths[last],
            moves: path(moves, parents, last),
            complete: true,
            states: seen.size,
            timeMs: elapsed(),
          };
        }
      }
    }

    return { solver: NAIVE, depth: -1, moves: null, complete: true, states: seen.size, timeMs: elapsed() };
  },
};

function path(moves: (Move | null)[], parents: number[], last: number): Move[] {
  const line: Move[] = [];
  for (let node = last; node > 0; node = parents[node]) line.push(moves[node] as Move);
  return line.toReversed();
}

function key(robots: Robots): string {
  return ROBOT_COLORS.map((colour) => {
    const cell = robots[colour];
    return cell ? `${cell.x},${cell.y}` : "-";
  }).join("|");
}
