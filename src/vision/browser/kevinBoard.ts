/**
 * Kevin Cox's engine, board in, moves out. The game is built through his documented Game API,
 * the same way the bench adapter does it, rather than by packing bytes by hand.
 *
 * Kept apart from the loader so the same builder serves the browser, which evaluates his glue
 * with stand-ins for Node's modules, and the command line, which imports his package directly.
 */
import type { Move, Puzzle, RobotColor } from "../../core/index.js";

export const CREDIT = {
  name: "ricochetrobots",
  version: "0.1.1",
  author: "Kevin Cox",
  licence: "Apache-2.0",
  url: "https://gitlab.com/kevincox/ricochetrobots",
};

export interface KevinAnswer {
  moves: Move[];
  states: number;
  timeMs: number;
}

export const SIZE = 16;
const COLOURS: RobotColor[] = ["black", "red", "green", "yellow", "blue"];

export interface Cell {
  x: number;
  y: number;
}

export interface Game {
  clear_mirror(cell: Cell): void;
  set_walls(cell: Cell, north: boolean, east: boolean, south: boolean, west: boolean): void;
  set_mirror(cell: Cell, left: boolean, robot: number): void;
  set_robot(index: number, cell: Cell): void;
  target: { robot: number | null; position: Cell };
  to_compact(): unknown;
}

export interface KevinApi {
  Game: { default(): Game };
  execute(request: unknown): {
    Solve: { steps?: Array<{ robot: number; direction: Move["dir"] }>; visited_states: number };
  };
}

const CENTRE: Cell[] = [
  { x: 7, y: 7 },
  { x: 8, y: 7 },
  { x: 7, y: 8 },
  { x: 8, y: 8 },
];

/**
 * A board with four robots can be handed to his five-robot engine only if the spare has
 * somewhere to stand where it can neither move nor be reached: the centre 2 by 2 is a sealed
 * box on the real board, walled on all sides and internally as well. Anywhere else the spare
 * is a live obstacle and the answer is no longer the four-robot one.
 */
export function spareCell(puzzle: Puzzle): Cell | null {
  return (
    CENTRE.find((cell) => {
      if (!enclosed(puzzle, cell)) return false;
      if (puzzle.target.cell.x === cell.x && puzzle.target.cell.y === cell.y) return false;
      return !Object.values(puzzle.robots).some((piece) => piece && piece.x === cell.x && piece.y === cell.y);
    }) ?? null
  );
}

function enclosed(puzzle: Puzzle, { x, y }: Cell): boolean {
  const north = (((puzzle.hWalls[y] ?? 0) >> x) & 1) === 1;
  const south = (((puzzle.hWalls[y + 1] ?? 0) >> x) & 1) === 1;
  const west = (((puzzle.vWalls[x] ?? 0) >> y) & 1) === 1;
  const east = (((puzzle.vWalls[x + 1] ?? 0) >> y) & 1) === 1;
  return north && south && west && east;
}

/** Why the engine cannot answer this board, or null when it can. */
export function refusal(puzzle: Puzzle): string | null {
  if (puzzle.width > SIZE || puzzle.height > SIZE) return `boards up to ${SIZE} by ${SIZE} only`;
  const missing = COLOURS.filter((colour) => !puzzle.robots[colour]).length;
  if (missing > 1) return `${missing} robots are missing and it can carry only one spare`;
  if (missing === 1 && spareCell(puzzle) === null) {
    return "the spare robot has nowhere sealed to stand, and a live spare would change the answer";
  }
  return null;
}

/** Runs his engine on a board already checked by `refusal`. */
export function run(loaded: KevinApi, puzzle: Puzzle): KevinAnswer {
  const spare = spareCell(puzzle) ?? { x: SIZE - 1, y: SIZE - 1 };
  const started = performance.now();
  const { Solve } = loaded.execute({ Solve: build(loaded, puzzle, spare).to_compact() });
  const steps = Solve.steps ?? [];
  const moves = steps.map((step) => ({ robot: COLOURS[step.robot], dir: step.direction }));
  return { moves, states: Solve.visited_states, timeMs: performance.now() - started };
}

function build({ Game }: KevinApi, puzzle: Puzzle, spare: Cell): Game {
  const game = Game.default();
  const inside = (x: number, y: number) => x < puzzle.width && y < puzzle.height;

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      // The default board is a real board, mirrors included: every cell is overwritten.
      game.clear_mirror({ x, y });
      if (!inside(x, y)) {
        game.set_walls({ x, y }, true, true, true, true);
        continue;
      }
      const north = (((puzzle.hWalls[y] ?? 0) >> x) & 1) === 1;
      const south = (((puzzle.hWalls[y + 1] ?? 0) >> x) & 1) === 1;
      const west = (((puzzle.vWalls[x] ?? 0) >> y) & 1) === 1;
      const east = (((puzzle.vWalls[x + 1] ?? 0) >> y) & 1) === 1;
      game.set_walls({ x, y }, north, east, south, west);
    }
  }

  const absent = COLOURS.find((colour) => !puzzle.robots[colour]) ?? "black";
  for (const mirror of puzzle.mirrors)
    game.set_mirror(mirror.cell, mirror.lean === "left", COLOURS.indexOf(mirror.robot ?? absent));

  for (const [index, colour] of COLOURS.entries()) game.set_robot(index, puzzle.robots[colour] ?? spare);

  game.target = {
    robot: puzzle.target.robot === null ? null : COLOURS.indexOf(puzzle.target.robot),
    position: puzzle.target.cell,
  };
  return game;
}
