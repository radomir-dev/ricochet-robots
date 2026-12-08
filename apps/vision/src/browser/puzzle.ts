/**
 * The board as the solver sees it: a puzzle built from the square a photo produced, with the
 * mirrors that sit under a robot dropped, since those are the robot, not a mirror.
 */
import type { Puzzle } from "ricochet-robots-core";
import { boardMirrors, type BoardTarget, type Quarter } from "../cv/index";
import type { Board } from "../solver/boardState";

export interface PuzzleSource {
  board: { hWalls: ArrayLike<number>; vWalls: ArrayLike<number>; robots: Board["robots"] };
  quarters: Array<{ id: string }>;
  target: BoardTarget;
}

export function puzzleOf(source: PuzzleSource, quarters: Quarter[]): Puzzle {
  return {
    id: "photo",
    width: 16,
    height: 16,
    hWalls: Array.from(source.board.hWalls),
    vWalls: Array.from(source.board.vWalls),
    robots: Object.fromEntries(
      Object.entries(source.board.robots)
        .filter(([, cell]) => cell !== null)
        .map(([colour, cell]) => [colour, { x: cell!.x, y: cell!.y }]),
    ),
    mirrors: [...boardMirrors(quarters).values()]
      .filter((mirror) => !underRobot(source.board.robots, mirror.cell))
      .map((mirror) => ({
        cell: { x: mirror.cell.x, y: mirror.cell.y },
        lean: mirror.left ? ("left" as const) : ("right" as const),
        robot: mirror.colour,
      })),
    target: {
      robot: source.target.colour === "any" ? null : source.target.colour,
      cell: { x: source.target.cell.x, y: source.target.cell.y },
    },
  };
}

export function underRobot(robots: Board["robots"], cell: { x: number; y: number }): boolean {
  return Object.values(robots).some((piece) => piece && piece.x === cell.x && piece.y === cell.y);
}
