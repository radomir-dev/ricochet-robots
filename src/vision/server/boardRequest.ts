import { boardTargets, type BoardTarget } from "../cv/shareLink";
import { QUARTERS, type Quarter } from "../cv/quarters";
import type { Board } from "../solver/boardState";

export interface SolveRequest {
  board: { hWalls: ArrayLike<number>; vWalls: ArrayLike<number>; robots: Board["robots"] };
  quarters: Array<{ id: string; color?: string }>;
  target?: unknown;
  solver?: string;
  timeLimitMs?: number;
}

export interface ParsedRequest {
  board: Board;
  quarters: Quarter[];
  targets: BoardTarget[];
  chosen: BoardTarget;
}

export function parseBoardRequest(request: SolveRequest): ParsedRequest {
  const board: Board = {
    hWalls: Uint16Array.from(request.board.hWalls),
    vWalls: Uint16Array.from(request.board.vWalls),
    robots: request.board.robots,
  };
  const quarters = request.quarters
    .map((quarter) => QUARTERS.find((known) => known.id === quarter.id))
    .filter((quarter): quarter is Quarter => Boolean(quarter));
  const targets = boardTargets(quarters);
  const chosen = (request.target as BoardTarget | undefined) ?? targets[0];
  if (!chosen) throw new Error("No target is available for this board");
  return { board, quarters, targets, chosen };
}
