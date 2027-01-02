import {
  boardMirrors,
  boardTargets,
  QUARTERS,
  type BoardTarget,
  type QuadrantSlot,
  type Quarter,
} from "../cv/index.js";
import { applyQuarter } from "../cv/quarters.js";
import { createBoard, type Board, type Cell, type RobotColor } from "../solver/boardState";

export interface TournamentConfig {
  games: number;
  robots: 4 | 5;
  mirrors: boolean;
  vortex: boolean;
  timerSeconds: number;
  bots: string[];
}

export interface GameBoard {
  quarters: Quarter[];
  targets: BoardTarget[];
  robots: Board["robots"];
  hWalls: number[];
  vWalls: number[];
}

const COLOURS: Array<Quarter["color"]> = ["red", "yellow", "green", "blue"];
const ROBOTS_4: RobotColor[] = ["red", "green", "yellow", "blue"];
const ROBOTS_5: RobotColor[] = ["black", "red", "green", "yellow", "blue"];
const CENTRE: Cell[] = [
  { x: 7, y: 7 },
  { x: 8, y: 7 },
  { x: 7, y: 8 },
  { x: 8, y: 8 },
];

export function randomDraw<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index--) {
    const swap = Math.floor(rng() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

export function drawGame(config: TournamentConfig, rng: () => number = Math.random): GameBoard {
  const quarters = randomDraw(
    COLOURS.map((colour) => drawQuarter(colour, config.mirrors, rng)),
    rng,
  );
  if (config.mirrors && !quarters.some((quarter) => quarter.mirrors.length > 0)) {
    const slot = Math.floor(rng() * quarters.length);
    const colour = quarters[slot].color;
    quarters[slot] = QUARTERS.find((quarter) => quarter.color === colour && quarter.variant === 0)!;
  }

  const board = createBoard();
  quarters.forEach((quarter, slot) => applyQuarter(board, quarter, slot as QuadrantSlot));
  const allTargets = boardTargets(quarters);
  const targets = randomDraw(
    config.vortex ? allTargets : allTargets.filter((target) => target.label !== "vortex"),
    rng,
  );
  const robots = placeRobots(board, quarters, allTargets, config.robots, rng);
  board.robots = robots;

  return {
    quarters,
    targets,
    robots,
    hWalls: Array.from(board.hWalls),
    vWalls: Array.from(board.vWalls),
  };
}

function drawQuarter(colour: Quarter["color"], mirrors: boolean, rng: () => number): Quarter {
  const variants = QUARTERS.filter((quarter) => quarter.color === colour);
  const allowed = mirrors ? variants : variants.filter((quarter) => quarter.mirrors.length === 0);
  return allowed[Math.floor(rng() * allowed.length)];
}

function placeRobots(
  board: Board,
  quarters: readonly Quarter[],
  targets: readonly BoardTarget[],
  count: 4 | 5,
  rng: () => number,
): Board["robots"] {
  const forbidden = new Set(CENTRE.map((cell) => `${cell.x},${cell.y}`));
  for (const key of boardMirrors(quarters).keys()) forbidden.add(key);
  for (const target of targets) forbidden.add(`${target.cell.x},${target.cell.y}`);

  const free: Cell[] = [];
  for (let y = 0; y < board.hWalls.length - 1; y++) {
    for (let x = 0; x < board.vWalls.length - 1; x++) {
      if (!forbidden.has(`${x},${y}`)) free.push({ x, y });
    }
  }
  const shuffled = randomDraw(free, rng);
  const placed: Board["robots"] = { black: null, red: null, green: null, yellow: null, blue: null };
  const colours = count === 5 ? ROBOTS_5 : ROBOTS_4;
  colours.forEach((colour, index) => {
    placed[colour] = shuffled[index] ?? null;
  });
  return placed;
}
