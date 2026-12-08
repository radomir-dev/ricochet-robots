import { ROBOT_COLORS, type Cell, type Move, type Puzzle, type RobotColor, type Robots } from "ricochet-robots-core";
import { isSolved, legalMoves, slide, trajectory } from "ricochet-robots-core";
import type { SolveOptions, SolveResult, Solver, SolverCredit } from "../solver.js";

const DIRECTIONS = ["N", "E", "S", "W"] as const;
const DEFAULT_MAX_STATES = 1_000_000;

export const ASTAR: SolverCredit = {
  name: "astar-slides",
  version: "0.1.0",
  author: "Radomir",
  licence: "MIT",
  url: "https://github.com/radomir-dev/ricochet-robots/tree/main/packages/solver",
  ported: false,
};

interface Node {
  robots: Robots;
  g: number;
  parent: Node | null;
  move: Move | null;
}

/**
 * A* over robot arrangements. The heuristic is the number of slides a lone robot needs to reach
 * the target from where it stands, searched backwards over the same slide rules — mirrors
 * included — which never overestimates, because the other robots can only add obstacles.
 *
 * Optimal by construction: a state is closed when it is popped, so a shorter path found later
 * still wins.
 */
export const astar: Solver = {
  credit: ASTAR,

  accepts() {
    return true;
  },

  async solve(puzzle: Puzzle, options: SolveOptions = {}): Promise<SolveResult> {
    const started = performance.now();
    const maxStates = options.maxStates ?? DEFAULT_MAX_STATES;
    const deadline = options.timeLimitMs === undefined ? Infinity : started + options.timeLimitMs;
    const elapsed = () => performance.now() - started;

    const root = { ...puzzle.robots };
    if (isSolved(puzzle, root)) return { solver: ASTAR, depth: 0, moves: [], complete: true, states: 1, timeMs: elapsed() };

    const distances = new Map(ROBOT_COLORS.map((colour) => [colour, relaxedDistances(puzzle, colour)]));
    const open = new Heap();
    const best = new Map<string, number>([[key(root), 0]]);
    const closed = new Set<string>();

    const start: Node = { robots: root, g: 0, parent: null, move: null };
    open.push(start, estimate(puzzle, distances, root));

    let states = 0;
    while (open.size > 0) {
      if (states > maxStates || performance.now() > deadline) {
        return { solver: ASTAR, depth: -1, moves: null, complete: false, states, timeMs: elapsed() };
      }

      const node = open.pop();
      const id = key(node.robots);
      if (closed.has(id)) continue;
      closed.add(id);
      states++;

      if (isSolved(puzzle, node.robots)) {
        return { solver: ASTAR, depth: node.g, moves: path(node), complete: true, states, timeMs: elapsed() };
      }

      for (const move of legalMoves(puzzle, node.robots)) {
        const to = slide(puzzle, node.robots, move.robot, move.dir);
        if (!to) continue;

        const robots: Robots = { ...node.robots, [move.robot]: to };
        const childId = key(robots);
        const g = node.g + 1;
        if (closed.has(childId) || (best.get(childId) ?? Infinity) <= g) continue;

        const child: Node = { robots, g, parent: node, move };
        best.set(childId, g);
        open.push(child, g + estimate(puzzle, distances, robots));
      }
    }

    return { solver: ASTAR, depth: -1, moves: null, complete: true, states, timeMs: elapsed() };
  },
};

/**
 * Slides a lone robot needs to reach the target from every cell, in a relaxation where it may
 * stop anywhere along a slide. Every real slide ends on a cell of that passage, so the relaxation
 * can only be quicker than the game: the count is a lower bound, and one slide ahead of any
 * reachable cell, which is what keeps A* consistent.
 */
function relaxedDistances(puzzle: Puzzle, robot: RobotColor): Map<number, number> {
  const sources = new Map<number, Cell[]>();
  for (let y = 0; y < puzzle.height; y++) {
    for (let x = 0; x < puzzle.width; x++) {
      const cell = { x, y };
      for (const dir of DIRECTIONS) {
        for (const reached of trajectory(puzzle, cell, dir, robot)) {
          const id = reached.y * 32 + reached.x;
          const known = sources.get(id);
          if (known) known.push(cell);
          else sources.set(id, [cell]);
        }
      }
    }
  }

  const distance = new Map<number, number>();
  const goal = puzzle.target.cell;
  distance.set(goal.y * 32 + goal.x, 0);

  let frontier: Cell[] = [goal];
  let depth = 0;
  while (frontier.length > 0) {
    depth++;
    const next: Cell[] = [];
    for (const cell of frontier) {
      for (const from of sources.get(cell.y * 32 + cell.x) ?? []) {
        const id = from.y * 32 + from.x;
        if (distance.has(id)) continue;
        distance.set(id, depth);
        next.push(from);
      }
    }
    frontier = next;
  }
  return distance;
}

function estimate(puzzle: Puzzle, distances: Map<RobotColor, Map<number, number>>, robots: Robots): number {
  const colours = puzzle.target.robot === null ? ROBOT_COLORS : [puzzle.target.robot];
  let best: number | undefined;

  for (const colour of colours) {
    const cell = robots[colour];
    if (!cell) continue;
    const value = distances.get(colour)?.get(cell.y * 32 + cell.x);
    if (value !== undefined && (best === undefined || value < best)) best = value;
  }
  return best ?? 0;
}

/** The target robot keeps its identity; the others are interchangeable. */
function key(robots: Robots): string {
  const cells = ROBOT_COLORS.filter((colour) => robots[colour]).map(
    (colour) => `${colour}:${robots[colour]!.x},${robots[colour]!.y}`,
  );
  return cells.sort().join("|");
}

function path(node: Node): Move[] {
  const moves: Move[] = [];
  for (let current: Node | null = node; current?.move; current = current.parent) moves.push(current.move);
  return moves.toReversed();
}

class Heap {
  private readonly items: Node[] = [];
  private readonly priorities: number[] = [];

  get size(): number {
    return this.items.length;
  }

  push(node: Node, priority: number): void {
    this.items.push(node);
    this.priorities.push(priority);
    for (let child = this.items.length - 1; child > 0; ) {
      const parent = (child - 1) >> 1;
      if (this.priorities[parent] <= this.priorities[child]) break;
      this.swap(parent, child);
      child = parent;
    }
  }

  pop(): Node {
    const top = this.items[0];
    const last = this.items.length - 1;
    this.swap(0, last);
    this.items.pop();
    this.priorities.pop();
    for (let parent = 0; ; ) {
      const left = parent * 2 + 1;
      const right = left + 1;
      let smallest = parent;
      if (left < this.items.length && this.priorities[left] < this.priorities[smallest]) smallest = left;
      if (right < this.items.length && this.priorities[right] < this.priorities[smallest]) smallest = right;
      if (smallest === parent) break;
      this.swap(parent, smallest);
      parent = smallest;
    }
    return top;
  }

  private swap(left: number, right: number): void {
    [this.items[left], this.items[right]] = [this.items[right], this.items[left]];
    [this.priorities[left], this.priorities[right]] = [this.priorities[right], this.priorities[left]];
  }
}
