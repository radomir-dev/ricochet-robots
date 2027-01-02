import { applyMove, isSolved, legalMoves, type Move, type Puzzle, type Robots } from "../../core/index.js";
import type { Capabilities, SolveOptions, SolveResult, Solver } from "../../adapters/index.js";
import { heuristicFor, stateKey, targetDistances } from "./targetDistance";

const DEFAULT_BEAM_WIDTH = 64;
const DEFAULT_MAX_STATES = 200_000;
const MAX_DEPTH = 200;

interface Node {
  robots: Robots;
  parent: Node | null;
  move: Move | null;
  depth: number;
  estimate: number;
}

/** Layer-by-layer search that keeps only the most promising fixed number of positions. */
export class BeamSearchSolver implements Solver {
  readonly name = "beam-search";
  readonly version = "0.1.0";
  readonly capabilities = { mirrors: "none" } satisfies Capabilities;

  async solve(puzzle: Puzzle, options: SolveOptions = {}): Promise<SolveResult> {
    if (puzzle.mirrors.length > 0) {
      return {
        depth: -1,
        moves: null,
        complete: false,
        unsupported: "this solver predates mirrors and cannot express them",
      };
    }
    const started = performance.now();
    const deadline = performance.now() + (options.timeLimitMs ?? Number.POSITIVE_INFINITY);
    const maxStates = options.maxStates ?? DEFAULT_MAX_STATES;
    const distances = targetDistances(puzzle, puzzle.target.cell);
    const root: Node = {
      robots: { ...puzzle.robots },
      parent: null,
      move: null,
      depth: 0,
      estimate: heuristicFor(puzzle, distances, puzzle.robots),
    };
    if (isSolved(puzzle, root.robots)) return found(0, [], 1, started);

    const seen = new Set<string>([stateKey(root.robots)]);
    let frontier: Node[] = [root];
    for (let depth = 1; depth <= MAX_DEPTH && frontier.length > 0; depth++) {
      if (seen.size > maxStates || performance.now() > deadline) return incomplete(seen.size, started);
      const nextLayer: Node[] = [];
      for (const node of frontier) {
        for (const move of legalMoves(puzzle, node.robots)) {
          const next = applyMove(puzzle, node.robots, move);
          if (!next) continue;
          const key = stateKey(next);
          if (seen.has(key)) continue;
          seen.add(key);
          const child: Node = {
            robots: next,
            parent: node,
            move,
            depth,
            estimate: heuristicFor(puzzle, distances, next),
          };
          if (isSolved(puzzle, next)) return found(depth, path(child), seen.size, started);
          nextLayer.push(child);
          if (seen.size > maxStates) return incomplete(seen.size, started);
        }
      }
      if (nextLayer.length === 0) return incomplete(seen.size, started);
      nextLayer.sort((left, right) => left.estimate - right.estimate || left.depth - right.depth);
      frontier = nextLayer.slice(0, DEFAULT_BEAM_WIDTH);
    }
    return incomplete(seen.size, started);
  }
}

function path(node: Node): Move[] {
  const moves: Move[] = [];
  for (let at: Node | null = node; at?.move; at = at.parent) moves.push(at.move);
  return moves.toReversed();
}

function found(depth: number, moves: Move[], states: number, started: number): SolveResult {
  return { depth, moves, states, complete: false, timeMs: performance.now() - started };
}

function incomplete(states: number, started: number): SolveResult {
  return { depth: -1, moves: null, states, complete: false, timeMs: performance.now() - started };
}
