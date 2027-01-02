import { ENGINES_DIR, incompatibility, readManifests, type Capabilities, type Solver } from "../../adapters/index.js";
import { loadSolvers } from "../../bench/solvers/registry";
import { parsePuzzle, passage, replay, type Puzzle, type Robots } from "../../core/index.js";
import { puzzleOf } from "../browser/puzzle";
import { FEATURED_BOTS } from "../featuredBots";
import type { Board, RobotColor } from "../solver/boardState";
import { parseBoardRequest, type SolveRequest } from "./boardRequest";

export interface BotInfo {
  id: string;
  name: string;
  version: string;
  author?: string;
  licence?: string;
  url?: string;
  summary?: string;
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
  wallMs?: number;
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
      const featured = new Set<string>(FEATURED_BOTS);
      const all: BotInfo[] = [
        {
          id: "kevincox",
          name: "Kevin Cox",
          version: kevin?.version ?? "0.0.0",
          author: kevin?.author ?? "Kevin Cox",
          licence: kevin?.licence,
          url: kevin?.url,
          summary: kevin?.summary,
          capabilities: kevin?.capabilities,
        },
      ];
      for (const solver of solvers.values()) {
        const extra = solver as Solver & { author?: string; licence?: string; url?: string; summary?: string };
        all.push({
          id: solver.name,
          name: solver.name,
          version: solver.version,
          author: extra.author,
          licence: extra.licence,
          url: extra.url,
          summary: extra.summary,
          capabilities: solver.capabilities,
        });
      }
      const infos = all.filter((info) => featured.has(info.id));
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
      const variants = variantsFor(puzzle, info.capabilities);
      if (variants.length > 0)
        return withCompatibility(
          info,
          undefined,
          variants.every((entry) => entry.adapted),
        );
      return withCompatibility(info, incompatibility(info.capabilities, puzzle), false);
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
    summary: info.summary,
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

interface Variant {
  puzzle: Puzzle;
  adapted: boolean;
}

function variantsFor(puzzle: Puzzle, capabilities: Capabilities | undefined): Variant[] {
  const needsColour = capabilities?.anyTarget === false && puzzle.target.robot === null;
  const bases = needsColour
    ? (Object.keys(puzzle.robots) as RobotColor[]).map((robot) => ({ ...puzzle, target: { ...puzzle.target, robot } }))
    : [puzzle];
  const variants: Variant[] = [];
  for (const base of bases) {
    if (incompatibility(capabilities, base) === undefined) {
      variants.push({ puzzle: base, adapted: false });
      continue;
    }
    const fenced = adaptPuzzle(base, capabilities);
    if (fenced) variants.push({ puzzle: fenced, adapted: true });
  }
  return variants;
}

function puzzleFrom(request: SolveRequest): Puzzle {
  const parsed = parseBoardRequest(request);
  return parsePuzzle(
    puzzleOf({ board: parsed.board, quarters: parsed.quarters, target: parsed.chosen }, parsed.quarters),
  );
}

export async function solveWithBot(
  request: SolveRequest,
  solverId: string,
  timeoutMs = BOT_TIMEOUT_MS,
): Promise<BotSolveResult> {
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

  const variants = variantsFor(puzzle, solver.capabilities);
  const reason = incompatibility(solver.capabilities, puzzle);
  if (variants.length === 0) return { solver: solverId, link: null, solution: null, unsupported: reason };

  const adapted = variants.every((entry) => entry.adapted);
  try {
    const started = performance.now();
    const deadline = started + timeoutMs;
    let best: { moves: Moves; depth?: number; states?: number } | null = null;
    let complete: boolean | undefined = true;
    let unsupported: string | undefined;
    let searchMs = 0;
    let reported = false;
    for (const variant of variants) {
      const remaining = deadline - performance.now();
      if (remaining <= 0) {
        complete = false;
        break;
      }
      const result = await solver.solve(variant.puzzle, { timeLimitMs: Math.floor(remaining) });
      if (result.unsupported) unsupported = result.unsupported;
      if (result.complete === false) complete = false;
      if (typeof result.timeMs === "number") {
        searchMs += result.timeMs;
        reported = true;
      }
      if (result.moves && (!best || result.moves.length < best.moves.length)) {
        best = { moves: result.moves, depth: result.depth, states: result.states };
      }
    }
    const wallMs = performance.now() - started;
    const timeMs = reported ? searchMs : wallMs;
    if (!best) {
      return { solver: solverId, link: null, solution: null, adapted, unsupported, timeMs, wallMs, complete };
    }
    const check = replay(puzzle, best.moves);
    if (!check.verdict.legal) {
      return { solver: solverId, link: null, solution: null, adapted, error: `Illegal plan: ${check.verdict.reason}` };
    }
    return {
      solver: solverId,
      link: null,
      solution: solutionOf(puzzle, best.moves),
      depth: best.moves.length,
      states: best.states,
      timeMs,
      wallMs,
      complete,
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

type Moves = NonNullable<Awaited<ReturnType<Solver["solve"]>>["moves"]>;

function solutionOf(puzzle: Puzzle, moves: Moves) {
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
