import { ROBOT_COLORS, step, type Cell, type Puzzle, type Robots } from "../../core/index.js";

const INF = 1_000_000;
const DIRECTIONS = ["N", "E", "S", "W"] as const;

/** Fewest single-robot slides from every cell to the target cell, ignoring other robots. */
export function targetDistances(puzzle: Puzzle, target: Cell): Int32Array {
  const size = puzzle.width * puzzle.height;
  const reverse: number[][] = Array.from({ length: size }, () => []);
  const index = (cell: Cell) => cell.y * puzzle.width + cell.x;

  for (let y = 0; y < puzzle.height; y++) {
    for (let x = 0; x < puzzle.width; x++) {
      const from = { x, y };
      for (const direction of DIRECTIONS) {
        let at = from;
        for (;;) {
          const next = step(puzzle, at, direction);
          if (!next) break;
          at = next;
        }
        if (at.x !== x || at.y !== y) reverse[index(at)].push(index(from));
      }
    }
  }

  const distances = new Int32Array(size).fill(INF);
  const goal = index(target);
  distances[goal] = 0;
  const queue = [goal];
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head];
    for (const previous of reverse[current]) {
      if (distances[previous] === INF) {
        distances[previous] = distances[current] + 1;
        queue.push(previous);
      }
    }
  }
  return distances;
}

export function heuristicFor(puzzle: Puzzle, distances: Int32Array, robots: Robots): number {
  const index = (cell: Cell) => cell.y * puzzle.width + cell.x;
  const named = puzzle.target.robot;
  if (named) {
    const cell = robots[named];
    return cell ? distances[index(cell)] : INF;
  }
  let best = INF;
  for (const colour of ROBOT_COLORS) {
    const cell = robots[colour];
    if (cell) best = Math.min(best, distances[index(cell)]);
  }
  return best;
}

export function stateKey(robots: Robots): string {
  return ROBOT_COLORS.map((colour) => {
    const cell = robots[colour];
    return cell ? `${cell.x},${cell.y}` : "-";
  }).join("|");
}
