import { ENGINES_DIR, incompatibility, readManifests, type Capabilities, type Solver } from "../../adapters/index.js";
import { loadSolvers } from "../../bench/solvers/registry";
import { parsePuzzle, passage, replay, type Puzzle, type Robots } from "../../core/index.js";
import { puzzleOf } from "../browser/puzzle";
import type { Board, RobotColor } from "../solver/boardState";
import { parseBoardRequest, type SolveRequest } from "./boardRequest";

export interface BotInfo {
  id: string;
  name: string;
  version: string;
  author?: string;
  licence?: string;
  url?: string;
  capabilities?: Capabilities;
  compatible?: boolean;
  adapted?: boolean;
  reason?: string;
}

export interface BotSolveResult {
  solver: string;
  link: string | null;
  solution: { moves: number; steps: Step[] } | null;
  missing?: boolean;
  depth?: number;
  states?: number;
  timeMs?: number;
  complete?: boolean;
  adapted?: boolean;
  unsupported?: string;
  error?: string;
}

interface Step {
  robot: number;
  direction: string;
  robots: Board["robots"];
  path: Array<{ x: number; y: number }>;
}

const VISION_ROBOTS: readonly RobotColor[] = ["black", "red", "green", "yellow", "blue"];
const BOT_TIMEOUT_MS = 60_000;

interface LoadedBots {
  infos: BotInfo[];
  solvers: Map<string, Solver>;
}

let loaded: Promise<LoadedBots> | null = null;

async function loadBots(): Promise<LoadedBots> {
  if (!loaded) {
    loaded = (async () => {
      const [manifests, loadedSolvers] = await Promise.all([readManifests(ENGINES_DIR), loadSolvers(ENGINES_DIR)]);
      const kevin = manifests.find((entry) => entry.name === "kevincox-wasm");
      const solvers = new Map<string, Solver>();
      for (const [name, info] of loadedSolvers) {
        if (name !== "kevincox-wasm") solvers.set(name, info.solver);
      }
      const infos: BotInfo[] = [
        {
          id: "kevincox",
          name: "Kevin Cox",
          version: kevin?.version ?? "0.0.0",
          author: kevin?.author ?? "Kevin Cox",
          licence: kevin?.licence,
          url: kevin?.url,
          capabilities: kevin?.capabilities,
        },
      ];
      for (const solver of solvers.values()) {
        const extra = solver as Solver & { author?: string; licence?: string; url?: string };
        infos.push({
          id: solver.name,
          name: solver.name,
          version: solver.version,
          author: extra.author,
          licence: extra.licence,
          url: extra.url,
          capabilities: solver.capabilities,
        });
      }
      return { infos, solvers };
    })();
  }
  return await loaded;
}

export async function listBots(request: SolveRequest): Promise<{ bots: BotInfo[]; error?: string }> {
  const { infos } = await loadBots();
  let puzzle: Puzzle;
  try {
    puzzle = puzzleFrom(request);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return { bots: infos.map((info) => withCompatibility(info, reason, false)), error: reason };
  }
  return {
    bots: infos.map((info) => {
      const reason = incompatibility(info.capabilities, puzzle);
      if (!reason) return withCompatibility(info, undefined, false);
      return adaptPuzzle(puzzle, info.capabilities)
        ? withCompatibility(info, undefined, true)
        : withCompatibility(info, reason, false);
    }),
  };
}

function withCompatibility(info: BotInfo, reason: string | undefined, adapted: boolean): BotInfo {
  return {
    id: info.id,
    name: info.name,
    version: info.version,
    author: info.author,
    licence: info.licence,
    url: info.url,
    capabilities: info.capabilities,
    compatible: reason === undefined,
    adapted,
    reason,
  };
}

function adaptPuzzle(puzzle: Puzzle, capabilities: Capabilities | undefined): Puzzle | undefined {
  const black = puzzle.robots.black;
  if (!black || puzzle.target.robot === "black") return undefined;
  const robots: Robots = { ...puzzle.robots };
  delete robots.black;
  if (Object.keys(robots).length === 0) return undefined;

  // Fence the black robot's cell so the four-robot solver sees the same barrier other robots do.
  const hWalls = [...puzzle.hWalls];
  const vWalls = [...puzzle.vWalls];
  hWalls[black.y] |= 1 << black.x;
  hWalls[black.y + 1] |= 1 << black.x;
  vWalls[black.x] |= 1 << black.y;
  vWalls[black.x + 1] |= 1 << black.y;
  const adapted: Puzzle = { ...puzzle, hWalls, vWalls, robots };
  return incompatibility(capabilities, adapted) === undefined ? adapted : undefined;
}

function puzzleFrom(request: SolveRequest): Puzzle {
  const parsed = parseBoardRequest(request);
  return parsePuzzle(
    puzzleOf({ board: parsed.board, quarters: parsed.quarters, target: parsed.chosen }, parsed.quarters),
  );
}

export async function solveWithBot(request: SolveRequest, solverId: string): Promise<BotSolveResult> {
  const { solvers } = await loadBots();
  const solver = solvers.get(solverId);
  if (!solver) return { solver: solverId, link: null, solution: null, error: `Unknown solver: ${solverId}` };

  let puzzle: Puzzle;
  try {
    puzzle = puzzleFrom(request);
  } catch (error) {
    return {
      solver: solverId,
      link: null,
      solution: null,
      error: `Cannot solve this board: ${error instanceof Error ? error.message : String(error)}`,
    };
  }

  let solverPuzzle = puzzle;
  let adapted = false;
  const reason = incompatibility(solver.capabilities, puzzle);
  if (reason) {
    const candidate = adaptPuzzle(puzzle, solver.capabilities);
    if (!candidate) return { solver: solverId, link: null, solution: null, unsupported: reason };
    solverPuzzle = candidate;
    adapted = true;
  }

  try {
    const started = performance.now();
    const result = await solver.solve(solverPuzzle, { timeLimitMs: BOT_TIMEOUT_MS });
    const elapsed = performance.now() - started;
    if (result.unsupported) {
      return { solver: solverId, link: null, solution: null, adapted, unsupported: result.unsupported };
    }
    if (!result.moves) {
      return {
        solver: solverId,
        link: null,
        solution: null,
        adapted,
        depth: result.depth,
        states: result.states,
        timeMs: result.timeMs ?? elapsed,
        complete: result.complete,
      };
    }
    const check = replay(puzzle, result.moves);
    if (!check.verdict.legal) {
      return { solver: solverId, link: null, solution: null, adapted, error: `Illegal plan: ${check.verdict.reason}` };
    }
    return {
      solver: solverId,
      link: null,
      solution: solutionOf(puzzle, result.moves),
      depth: result.depth,
      states: result.states,
      timeMs: result.timeMs ?? elapsed,
      complete: result.complete,
      adapted,
    };
  } catch (error) {
    return {
      solver: solverId,
      link: null,
      solution: null,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

function solutionOf(puzzle: Puzzle, moves: NonNullable<Awaited<ReturnType<Solver["solve"]>>["moves"]>) {
  let robots: Robots = { ...puzzle.robots };
  const steps: Step[] = moves.map((move) => {
    const from = robots[move.robot];
    if (!from) throw new Error(`${move.robot} is not on the board`);
    const crossed = passage(puzzle, robots, move.robot, move.dir);
    const to = crossed[crossed.length - 1] ?? from;
    robots = { ...robots, [move.robot]: to };
    const snapshot = Object.fromEntries(
      VISION_ROBOTS.map((colour) => [colour, robots[colour] ? { ...robots[colour] } : null]),
    ) as Board["robots"];
    return {
      robot: VISION_ROBOTS.indexOf(move.robot),
      direction: move.dir,
      robots: snapshot,
      path: [{ x: from.x, y: from.y }, ...crossed.map((cell) => ({ x: cell.x, y: cell.y }))],
    };
  });
  return { moves: steps.length, steps };
}
