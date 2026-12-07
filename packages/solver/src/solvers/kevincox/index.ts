import type { Move, Puzzle, RobotColor } from "ricochet-robots-core";
import { ROBOT_COLORS } from "ricochet-robots-core";
import { isSolved, slide } from "ricochet-robots-core";
import type { SolveOptions, SolveResult, Solver, SolverCredit } from "../../solver.js";

const SIZE = 16;
const COLOURS = ["black", "red", "green", "yellow", "blue"] as const;
const ANY_ROBOT = 255;
const MIRROR_TAG = 0b0100_0000;
const LEAN_LEFT = 0b1000_0000;

export const KEVINCOX: SolverCredit = {
  name: "kevincox",
  version: "0.1.0",
  author: "Kevin Cox",
  licence: "Apache-2.0",
  url: "https://gitlab.com/kevincox/ricochetrobots",
  ported: true,
};

type Wasm = { execute: (message: unknown) => { Solve: { steps?: Step[]; visited_states?: number } } };
type Step = { robot: number; direction: Move["dir"] };

let ready: Promise<Wasm> | undefined;

/** Loaded on first use, so a bundle pays the 76 KB of wasm only when this engine is picked. */
async function engine(): Promise<Wasm> {
  ready ??= (async () => {
    const module = (await import("./vendor/ricochetrobots.js")) as unknown as {
      default: (input: { module_or_path: Uint8Array }) => Promise<unknown>;
      execute: Wasm["execute"];
    };
    const bytes = await readModule();
    await module.default({ module_or_path: bytes });
    return { execute: module.execute };
  })();
  return ready;
}

async function readModule(): Promise<Uint8Array> {
  const url = new URL("./vendor/ricochetrobots_bg.wasm", import.meta.url);

  if (url.protocol === "file:") {
    const [{ readFile }, { fileURLToPath }] = await Promise.all([import("node:fs/promises"), import("node:url")]);
    return new Uint8Array(await readFile(fileURLToPath(url)));
  }

  const response = await fetch(url);
  return new Uint8Array(await response.arrayBuffer());
}

/**
 * Kevin Cox's A* solver, compiled to WebAssembly. Its board is fixed at 16 by 16 with five
 * robots, so a smaller puzzle is sealed into the corner with the spare robots parked outside
 * it, and every robot count up to five comes through unchanged.
 */
export const kevincox: Solver = {
  credit: KEVINCOX,

  accepts(puzzle) {
    return puzzle.width <= SIZE && puzzle.height <= SIZE && Object.keys(puzzle.robots).length <= 5;
  },

  async solve(puzzle: Puzzle, options: SolveOptions = {}): Promise<SolveResult> {
    const started = performance.now();
    const unsupported = refusal(puzzle);
    if (unsupported) return { solver: KEVINCOX, depth: -1, moves: null, complete: false, unsupported };

    const { bytes, exact } = encode(puzzle);
    const wasm = await engine();
    const { Solve: solution } = wasm.execute({ Solve: base64(bytes) });
    const steps = solution.steps ?? [];
    const timeMs = performance.now() - started;

    if (steps.length === 0 && !isSolved(puzzle, puzzle.robots)) {
      return { solver: KEVINCOX, depth: -1, moves: null, complete: exact, states: solution.visited_states, timeMs };
    }

    return {
      solver: KEVINCOX,
      depth: steps.length,
      moves: steps.map((step) => ({ robot: COLOURS[step.robot] as RobotColor, dir: step.direction })),
      complete: exact,
      states: solution.visited_states,
      timeMs,
    };
  },
};

function refusal(puzzle: Puzzle): string | undefined {
  if (puzzle.width > SIZE || puzzle.height > SIZE) return `boards are at most ${SIZE} by ${SIZE}`;
  const robots = Object.keys(puzzle.robots).length;
  if (robots > 5) return `at most five robots, this board has ${robots}`;
  if (robots < 5 && puzzle.width === SIZE && puzzle.height === SIZE) {
    return `${robots} robots leave nowhere to park the spare ones on a full board`;
  }
  return undefined;
}

/**
 * The compact format the engine reads, built from a puzzle. Returns `exact: false` when a robot
 * had to be parked inside the playable region, because it then becomes a movable obstacle.
 */
function encode(puzzle: Puzzle): { bytes: number[]; exact: boolean } {
  const { hWalls, vWalls } = sealedWalls(puzzle);
  const { cells, parked, intruders } = placeRobots(puzzle);

  const bytes = [SIZE, SIZE];
  pushWallColumns(bytes, hWalls);
  pushWallRows(bytes, vWalls);

  const mirrors = puzzle.mirrors ?? [];
  bytes.push(mirrors.length);
  for (const mirror of mirrors) {
    const robot = mirror.robot ?? COLOURS[[...parked][0] ?? 0];
    bytes.push((mirror.cell.x << 4) | mirror.cell.y);
    bytes.push(MIRROR_TAG | (mirror.lean === "left" ? LEAN_LEFT : 0) | COLOURS.indexOf(robot));
  }

  bytes.push(5);
  for (const cell of cells) bytes.push((cell.x << 4) | cell.y);
  bytes.push((puzzle.target.cell.x << 4) | puzzle.target.cell.y);
  bytes.push(puzzle.target.robot === null ? ANY_ROBOT : COLOURS.indexOf(puzzle.target.robot));

  return { bytes, exact: intruders === 0 };
}

function placeRobots(puzzle: Puzzle): { cells: { x: number; y: number }[]; parked: Set<number>; intruders: number } {
  const { width, height } = puzzle;
  const cells = COLOURS.map((colour) => puzzle.robots[colour] ?? null);
  const parked = new Set<number>();
  const intruders = new Set<number>();
  if (cells.every((cell) => cell !== null)) return { cells: cells as { x: number; y: number }[], parked, intruders: 0 };

  const taken = new Set(cells.filter(Boolean).map((cell) => `${cell!.x},${cell!.y}`));
  for (const mirror of puzzle.mirrors ?? []) taken.add(`${mirror.cell.x},${mirror.cell.y}`);
  taken.add(`${puzzle.target.cell.x},${puzzle.target.cell.y}`);

  const spare: [number, number, boolean][] = [];
  for (let y = SIZE - 1; y >= height; y--) for (let x = SIZE - 1; x >= 0; x--) spare.push([x, y, false]);
  for (let y = height - 1; y >= 0; y--) for (let x = SIZE - 1; x >= width; x--) spare.push([x, y, false]);
  for (let y = SIZE - 1; y >= 0; y--) for (let x = SIZE - 1; x >= 0; x--) spare.push([x, y, true]);

  let next = 0;
  for (let index = 0; index < cells.length; index++) {
    if (cells[index]) continue;
    for (;;) {
      const [x, y, live] = spare[next++];
      if (taken.has(`${x},${y}`)) continue;
      cells[index] = { x, y };
      taken.add(`${x},${y}`);
      (live ? intruders : parked).add(index);
      break;
    }
  }
  return { cells: cells as { x: number; y: number }[], parked, intruders: intruders.size };
}

function sealedWalls(puzzle: Puzzle): { hWalls: number[]; vWalls: number[] } {
  const { width, height } = puzzle;
  const hWalls = Array.from({ length: SIZE + 1 }, (_, y) => puzzle.hWalls[y] ?? 0);
  const vWalls = Array.from({ length: SIZE + 1 }, (_, x) => puzzle.vWalls[x] ?? 0);

  hWalls[0] = 0xffff;
  vWalls[0] = 0xffff;
  hWalls[SIZE] = 0xffff;
  vWalls[SIZE] = 0xffff;
  if (height < SIZE) hWalls[height] |= (1 << width) - 1;
  if (width < SIZE) vWalls[width] |= (1 << height) - 1;
  return { hWalls, vWalls };
}

function pushWallColumns(bytes: number[], hWalls: number[]): void {
  for (let x = 0; x < SIZE; x++) {
    let mask = 1;
    for (let y = 0; y < SIZE; y++) if ((hWalls[y] >> x) & 1) mask |= 1 << y;
    bytes.push(mask & 0xff, (mask >> 8) & 0xff);
  }
}

function pushWallRows(bytes: number[], vWalls: number[]): void {
  for (let y = 0; y < SIZE; y++) {
    let mask = 1;
    for (let x = 0; x < SIZE; x++) if ((vWalls[x] >> y) & 1) mask |= 1 << x;
    bytes.push(mask & 0xff, (mask >> 8) & 0xff);
  }
}

function base64(bytes: number[]): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
