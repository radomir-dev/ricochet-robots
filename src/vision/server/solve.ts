import "./imageData";
import { initReference, solveWithReference } from "../solver/reference";
import { solverLink } from "../cv/shareLink";
import type { Board } from "../solver/boardState";
import type { Quarter } from "../cv/quarters";
import { boardMirrors, slidePath } from "../cv/mirrorPath";
import type { Cell, Direction, RobotColor } from "../solver/boardState";
import { parseBoardRequest, type SolveRequest } from "./boardRequest";
import { solveWithBot } from "./bots";

export type { SolveRequest } from "./boardRequest";

let loaded: Promise<void> | null = null;

const DIRECTIONS: Record<string, Direction> = { N: 0, E: 1, S: 2, W: 3 };
const ROBOT_ORDER: RobotColor[] = ["black", "red", "green", "yellow", "blue"];

type Step = { robot: number; direction: string; robots: Array<Cell | null> };

/**
 * Adds the cells each move crosses so the client can animate bounces off
 * mirrors instead of a straight diagonal.
 */
function withPaths(board: Board, quarters: Quarter[], solution: { steps?: unknown[] }): unknown {
  const steps = solution.steps as Step[] | undefined;
  if (!steps) return solution;

  const mirrors = boardMirrors(quarters);
  let state = ROBOT_ORDER.map((colour) => board.robots[colour]);

  const withPath = steps.map((step) => {
    const cells = pathOf(board, mirrors, step, state);
    state = step.robots;
    return Object.assign({}, step, { path: cells });
  });

  return { ...solution, steps: withPath };
}

function pathOf(board: Board, mirrors: ReturnType<typeof boardMirrors>, step: Step, state: Array<Cell | null>): Cell[] {
  const from = state[step.robot];
  const to = step.robots[step.robot];
  if (!from || !to) return [];

  const route = slidePath(
    board,
    mirrors,
    ROBOT_ORDER[step.robot],
    from,
    DIRECTIONS[step.direction] ?? 0,
    occupiedCells(state, from),
  );
  const last = route[route.length - 1];
  return last && last.x === to.x && last.y === to.y ? route : [from, to];
}

function occupiedCells(state: Array<Cell | null>, from: Cell): Set<string> {
  const occupied = new Set<string>();
  for (const cell of state) if (cell) occupied.add(`${cell.x},${cell.y}`);
  occupied.delete(`${from.x},${from.y}`);
  return occupied;
}

async function loadSolver(): Promise<void> {
  if (!loaded) loaded = initReference();
  await loaded;
}

export async function solveBoard(request: SolveRequest): Promise<unknown> {
  if (request.solver && request.solver !== "kevincox") return solveWithBot(request, request.solver);
  await loadSolver();
  const { board, quarters, targets, chosen } = parseBoardRequest(request);
  const complete = Object.values(board.robots).every((cell) => cell !== null);
  if (!complete) return { targets, link: null, solution: null, missing: true };

  const link = solverLink(board, quarters, chosen);
  const started = performance.now();
  const solution = link ? await solveWithReference(link.split("#s=")[1]) : null;
  const timeMs = link ? performance.now() - started : undefined;
  return {
    targets,
    link,
    solution: solution ? withPaths(board, quarters, solution) : null,
    missing: false,
    timeMs,
  };
}
