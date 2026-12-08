import { isSolved } from "./rules.js";
import { slide } from "./rules.js";
import { replay } from "./referee.js";
import type { Cell, Direction, Move, Puzzle, RobotColor, Robots } from "./puzzle.js";

/** How tidy a path is: fewer robots touched, and fewer hand-overs between them. */
export interface Tidiness {
  robots: number;
  switches: number;
}

export interface Prettier {
  moves: Move[];
  before: Tidiness;
  after: Tidiness;
  /** True when the returned list differs from the one handed in. */
  changed: boolean;
}

const DIRECTIONS: Direction[] = ["N", "E", "S", "W"];

export function tidiness(moves: Move[]): Tidiness {
  const robots = new Set(moves.map((move) => move.robot));
  let switches = 0;
  for (let index = 1; index < moves.length; index++) if (moves[index]!.robot !== moves[index - 1]!.robot) switches++;
  return { robots: robots.size, switches };
}

/**
 * Reorders an optimal path so the same robot keeps the turn longer, without ever changing how
 * many moves it takes. Every candidate is replayed: a reorder that slides nothing, or ends off
 * the target, is discarded even if it looks tidier on paper.
 */
export function prettify(puzzle: Puzzle, moves: Move[], options: { beam?: number } = {}): Prettier {
  const before = tidiness(moves);
  const asIs = replay(puzzle, moves).verdict.legal ? moves : null;

  let best: Move[] | null = asIs;
  let bestScore = asIs ? before : { robots: Infinity, switches: Infinity };

  for (const candidate of [blocks(puzzle, moves), beam(puzzle, moves, options.beam ?? 300)]) {
    if (!candidate) continue;
    const verdict = replay(puzzle, candidate).verdict;
    if (!verdict.legal) continue;
    const score = tidiness(candidate);
    if (better(score, bestScore)) {
      best = candidate;
      bestScore = score;
    }
  }

  const chosen = best ?? moves;
  return { moves: chosen, before, after: tidiness(chosen), changed: chosen !== moves };
}

function better(a: Tidiness, b: Tidiness): boolean {
  if (a.robots !== b.robots) return a.robots < b.robots;
  return a.switches < b.switches;
}

/**
 * The clean shape: every robot plays all of its moves in one run. Only the order of the runs
 * and the order inside each run are free, and the robots that are not playing stand still, so a
 * run is a small search over the moving robot's cell and its remaining moves.
 */
function blocks(puzzle: Puzzle, moves: Move[]): Move[] | null {
  const robots = [...new Set(moves.map((move) => move.robot))];
  const counts = new Map<RobotColor, Map<Direction, number>>();
  for (const robot of robots) {
    const byDirection = new Map<Direction, number>();
    for (const move of moves) if (move.robot === robot) byDirection.set(move.dir, (byDirection.get(move.dir) ?? 0) + 1);
    counts.set(robot, byDirection);
  }

  for (const order of permutations(robots)) {
    const sequence = order.map((robot) => ({
      robot,
      dirs: [...(counts.get(robot) ?? new Map<Direction, number>())].flatMap(([dir, count]) =>
        Array.from({ length: count }, () => dir),
      ),
    }));
    const found = orderRuns(puzzle, sequence, 0, { ...puzzle.robots }, []);
    if (found) return found;
  }
  return null;
}

/** Depth-first over the runs: each run may end in more than one cell, and later runs care. */
function orderRuns(
  puzzle: Puzzle,
  runs: { robot: RobotColor; dirs: Direction[] }[],
  index: number,
  robots: Robots,
  path: Move[],
): Move[] | null {
  if (index === runs.length) return isSolved(puzzle, robots) ? path : null;

  const run = runs[index]!;
  for (const end of runEnds(puzzle, run.robot, robots, run.dirs)) {
    const found = orderRuns(puzzle, runs, index + 1, { ...robots, [run.robot]: end.cell }, [...path, ...end.moves]);
    if (found) return found;
  }
  return null;
}

/** Every cell the robot can finish its run on, with the order of moves that gets there. */
function runEnds(puzzle: Puzzle, robot: RobotColor, robots: Robots, dirs: Direction[]): { cell: Cell; moves: Move[] }[] {
  const start = robots[robot];
  if (!start) return [];

  type State = { cell: Cell; left: Direction[]; path: Move[] };
  const ends = new Map<string, Move[]>();
  const seen = new Set<string>();
  const stack: State[] = [{ cell: start, left: [...dirs], path: [] }];

  while (stack.length > 0) {
    const state = stack.pop()!;
    if (state.left.length === 0) {
      const key = `${state.cell.x},${state.cell.y}`;
      if (!ends.has(key)) ends.set(key, state.path);
      continue;
    }

    for (let pick = 0; pick < state.left.length; pick++) {
      const dir = state.left[pick]!;
      const to = slide(puzzle, { ...robots, [robot]: state.cell }, robot, dir);
      if (!to) continue;

      const left = state.left.filter((_, at) => at !== pick);
      const seenKey = `${to.x},${to.y}|${left.slice().sort().join("")}`;
      if (seen.has(seenKey)) continue;
      seen.add(seenKey);
      stack.push({ cell: to, left, path: [...state.path, { robot, dir }] });
    }
  }

  return [...ends].map(([key, moves]) => {
    const [x, y] = key.split(",").map(Number);
    return { cell: { x: x!, y: y! }, moves };
  });
}

/**
 * The safety net for paths that genuinely interleave — a robot that has to be parked between
 * two of another's moves. Keeps the best few states at each step and stops at a solved board.
 */
function beam(puzzle: Puzzle, moves: Move[], width: number): Move[] | null {
  type State = { robots: Robots; left: { robot: RobotColor; dir: Direction }[]; path: Move[]; last: RobotColor | null; switches: number };

  let frontier: State[] = [{ robots: { ...puzzle.robots }, left: moves.map((move) => ({ ...move })), path: [], last: null, switches: 0 }];

  for (let depth = 0; depth < moves.length; depth++) {
    const next = new Map<string, State>();

    for (const state of frontier) {
      for (let index = 0; index < state.left.length; index++) {
        const { robot, dir } = state.left[index]!;
        const to = slide(puzzle, state.robots, robot, dir);
        if (!to) continue;

        const candidate: State = {
          robots: { ...state.robots, [robot]: to },
          left: state.left.filter((_, at) => at !== index),
          path: [...state.path, { robot, dir }],
          last: robot,
          switches: state.switches + (state.last !== null && state.last !== robot ? 1 : 0),
        };

        const key = `${keyOf(candidate.robots)}|${candidate.switches}`;
        const known = next.get(key);
        if (!known || candidate.switches < known.switches) next.set(key, candidate);
      }
    }

    if (next.size === 0) return null;
    frontier = [...next.values()]
      .sort((a, b) => a.switches - b.switches || robotsOf(a.robots) - robotsOf(b.robots))
      .slice(0, width);
  }

  const solved = frontier.filter((state) => isSolved(puzzle, state.robots)).sort((a, b) => a.switches - b.switches);
  return solved[0]?.path ?? null;
}

function robotsOf(robots: Robots): number {
  return Object.values(robots).filter(Boolean).length;
}

function keyOf(robots: Robots): string {
  return Object.entries(robots)
    .filter(([, cell]) => Boolean(cell))
    .map(([colour, cell]) => `${colour[0]}${cell!.x},${cell!.y}`)
    .sort()
    .join(";");
}

function* permutations<T>(items: T[]): Generator<T[]> {
  if (items.length <= 1) {
    yield [...items];
    return;
  }
  for (let index = 0; index < items.length; index++) {
    const rest = [...items.slice(0, index), ...items.slice(index + 1)];
    for (const tail of permutations(rest)) yield [items[index]!, ...tail];
  }
}
