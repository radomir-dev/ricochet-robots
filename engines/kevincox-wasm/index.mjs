// Kevin Cox's solver, from his npm package (ricochetrobots, Apache-2.0), speaking the adapter
// protocol. The board is built through his documented API rather than by packing bytes by
// hand, so a new release of his package cannot silently change what our bytes mean.
//
// His board is 16 by 16 with five robots, and Robot::BLACK is index 0. A smaller puzzle is
// sealed into the corner and its spare robots are parked outside the playable region; a
// full-size board with fewer than five robots has nowhere safe to park them.

import { Game, execute } from "ricochetrobots";

const SIZE = 16;
const COLOURS = ["black", "red", "green", "yellow", "blue"];
const ANY_ROBOT = null;
const CENTRE = [
  { x: 7, y: 7 },
  { x: 8, y: 7 },
  { x: 7, y: 8 },
  { x: 8, y: 8 },
];

let input = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk) => (input += chunk));
process.stdin.on("end", () => {
  try {
    process.stdout.write(`${JSON.stringify(solve(JSON.parse(input).puzzle))}\n`);
  } catch (error) {
    process.stderr.write(`${error?.stack ?? error}\n`);
    process.exitCode = 1;
  }
});

function solve(puzzle) {
  const refused = refusal(puzzle);
  if (refused) return { unsupported: refused };

  const game = build(puzzle);
  const started = performance.now();
  const { Solve: solution } = execute({ Solve: game.to_compact() });
  const timeMs = performance.now() - started;
  const steps = solution.steps ?? [];

  if (steps.length === 0 && !alreadySolved(puzzle)) {
    return { depth: -1, moves: null, complete: true, states: solution.visited_states, timeMs };
  }

  return {
    depth: steps.length,
    moves: steps.map((step) => ({ robot: COLOURS[step.robot], dir: step.direction })),
    complete: true,
    states: solution.visited_states,
    timeMs,
  };
}

function refusal(puzzle) {
  if (puzzle.width > SIZE || puzzle.height > SIZE) return `boards are at most ${SIZE} by ${SIZE}`;
  const robots = Object.keys(puzzle.robots).length;
  if (robots > 5) return `at most five robots, this board has ${robots}`;
  const missing = COLOURS.filter((colour) => !puzzle.robots[colour]).length;
  if (puzzle.width === SIZE && puzzle.height === SIZE && missing > 1) {
    return `${missing} robots are missing and the sealed centre has room for one spare`;
  }
  if (puzzle.width === SIZE && puzzle.height === SIZE && missing === 1 && spareCell(puzzle) === null) {
    return "the spare robot has nowhere sealed to park on a full board";
  }
  if (puzzle.mirrors.some((mirror) => mirror.robot === null) && robots === 5) {
    return "a colourless mirror needs a colour that is off the board to bounce every robot";
  }
  return undefined;
}

function spareCell(puzzle) {
  return (
    CENTRE.find((cell) => {
      const north = (((puzzle.hWalls[cell.y] ?? 0) >> cell.x) & 1) === 1;
      const south = (((puzzle.hWalls[cell.y + 1] ?? 0) >> cell.x) & 1) === 1;
      const west = (((puzzle.vWalls[cell.x] ?? 0) >> cell.y) & 1) === 1;
      const east = (((puzzle.vWalls[cell.x + 1] ?? 0) >> cell.y) & 1) === 1;
      if (!(north && south && west && east)) return false;
      if (puzzle.target.cell.x === cell.x && puzzle.target.cell.y === cell.y) return false;
      return !Object.values(puzzle.robots).some(
        (piece) => piece && piece.x === cell.x && piece.y === cell.y,
      );
    }) ?? null
  );
}

function build(puzzle) {
  const game = Game.default();
  const inside = (x, y) => x < puzzle.width && y < puzzle.height;

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      // The default board is a real board, mirrors included: every cell is overwritten.
      game.clear_mirror({ x, y });
      if (!inside(x, y)) {
        game.set_walls({ x, y }, true, true, true, true);
        continue;
      }
      const north = ((puzzle.hWalls[y] ?? 0) >> x & 1) === 1;
      const south = ((puzzle.hWalls[y + 1] ?? 0) >> x & 1) === 1;
      const west = ((puzzle.vWalls[x] ?? 0) >> y & 1) === 1;
      const east = ((puzzle.vWalls[x + 1] ?? 0) >> y & 1) === 1;
      game.set_walls({ x, y }, north, east, south, west);
    }
  }

  const absent = COLOURS.find((colour) => !puzzle.robots[colour]) ?? "black";
  for (const mirror of puzzle.mirrors) {
    const colour = mirror.robot ?? absent;
    game.set_mirror({ x: mirror.cell.x, y: mirror.cell.y }, mirror.lean === "left", COLOURS.indexOf(colour));
  }

  const spare = spareCell(puzzle) ?? { x: SIZE - 1, y: SIZE - 1 };
  for (const [index, colour] of COLOURS.entries()) {
    const cell = puzzle.robots[colour];
    game.set_robot(index, cell ? { x: cell.x, y: cell.y } : spare);
  }

  game.target = {
    robot: puzzle.target.robot === null ? ANY_ROBOT : COLOURS.indexOf(puzzle.target.robot),
    position: { x: puzzle.target.cell.x, y: puzzle.target.cell.y },
  };
  return game;
}

function alreadySolved(puzzle) {
  const target = puzzle.target;
  if (target.robot === null) return Object.values(puzzle.robots).some((cell) => same(cell, target.cell));
  return same(puzzle.robots[target.robot], target.cell);
}

function same(a, b) {
  return Boolean(a && b && a.x === b.x && a.y === b.y);
}
