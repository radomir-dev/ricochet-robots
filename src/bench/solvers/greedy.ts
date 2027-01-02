import { applyMove, isSolved, legalMoves, type Move, type Puzzle, type Robots } from "../../core/index.js";
import type { Capabilities, SolveOptions, SolveResult, Solver } from "../../adapters/index.js";
import { heuristicFor, stateKey, targetDistances } from "./targetDistance";

const DEFAULT_MAX_STATES = 200_000;

interface Node {
  robots: Robots;
  parent: Node | null;
  move: Move | null;
  depth: number;
  estimate: number;
}

/** Best-first search that always expands the position whose target robot looks closest. */
export class GreedyBestFirstSolver implements Solver {
  readonly name = "greedy-best-first";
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
    if (isSolved(puzzle, root.robots)) return done(0, [], 1, started);

    const queue = new Heap((a, b) => a.estimate - b.estimate || a.depth - b.depth);
    const seen = new Set<string>([stateKey(root.robots)]);
    queue.push(root);

    while (queue.size > 0) {
      if (seen.size > maxStates || performance.now() > deadline) {
        return stopped(seen.size, started);
      }
      const node = queue.pop()!;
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
          depth: node.depth + 1,
          estimate: heuristicFor(puzzle, distances, next),
        };
        if (isSolved(puzzle, next)) return done(child.depth, path(child), seen.size, started);
        queue.push(child);
      }
    }
    return { depth: -1, moves: null, states: seen.size, complete: true, timeMs: performance.now() - started };
  }
}

function path(node: Node): Move[] {
  const moves: Move[] = [];
  for (let at: Node | null = node; at?.move; at = at.parent) moves.push(at.move);
  return moves.toReversed();
}

function done(depth: number, moves: Move[], states: number, started: number): SolveResult {
  return { depth, moves, states, complete: false, timeMs: performance.now() - started };
}

function stopped(states: number, started: number): SolveResult {
  return { depth: -1, moves: null, states, complete: false, timeMs: performance.now() - started };
}

class Heap {
  private items: Node[] = [];

  constructor(private readonly compare: (left: Node, right: Node) => number) {}

  get size(): number {
    return this.items.length;
  }

  push(node: Node): void {
    this.items.push(node);
    let index = this.items.length - 1;
    while (index > 0) {
      const parent = (index - 1) >> 1;
      if (this.compare(this.items[parent], this.items[index]) <= 0) break;
      [this.items[parent], this.items[index]] = [this.items[index], this.items[parent]];
      index = parent;
    }
  }

  pop(): Node | undefined {
    const top = this.items[0];
    const last = this.items.pop();
    if (top === undefined || last === undefined) return top;
    if (this.items.length === 0) return top;
    this.items[0] = last;
    let index = 0;
    for (;;) {
      const left = index * 2 + 1;
      const right = left + 1;
      let smallest = index;
      if (left < this.items.length && this.compare(this.items[left], this.items[smallest]) < 0) smallest = left;
      if (right < this.items.length && this.compare(this.items[right], this.items[smallest]) < 0) smallest = right;
      if (smallest === index) break;
      [this.items[smallest], this.items[index]] = [this.items[index], this.items[smallest]];
      index = smallest;
    }
    return top;
  }
}
