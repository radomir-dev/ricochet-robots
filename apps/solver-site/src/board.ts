import type { Puzzle, Robots } from "ricochet-robots-core";
import { trajectory } from "ricochet-robots-core";
import { HtmlBoard, SolutionPlayer, type Board, type Cell, type MoveStep } from "ricochet-robots-board";

/** The board as the renderer wants it: walls as numbers, and every robot either placed or not. */
export function boardOf(puzzle: Puzzle): Board {
  return {
    hWalls: puzzle.hWalls,
    vWalls: puzzle.vWalls,
    robots: { ...emptyRobots(), ...puzzle.robots },
  };
}

function emptyRobots(): Record<"red" | "yellow" | "green" | "blue" | "black", Cell | null> {
  return { red: null, yellow: null, green: null, blue: null, black: null };
}

/**
 * Turns a bare move list into the per-move positions the player animates, using the same rules
 * the referee replays: nothing here is taken on trust from the solver.
 */
export function stepsOf(puzzle: Puzzle, moves: Array<{ robot: string; dir: string }>): MoveStep[] {
  let robots: Robots = { ...puzzle.robots };
  const steps: MoveStep[] = [];
  for (const move of moves) {
    const colour = move.robot as keyof Robots;
    const from = robots[colour];
    if (!from) break;
    const path = trajectory(puzzle, from, move.dir as "N" | "E" | "S" | "W", colour);
    const to = path[path.length - 1];
    robots = { ...robots, [colour]: to };
    steps.push({
      robot: ORDER.indexOf(colour),
      direction: move.dir,
      robots: ORDER.map((one) => robots[one] ?? null),
      path,
    });
  }
  return steps;
}

const ORDER: Array<keyof Robots> = ["black", "red", "green", "yellow", "blue"];

/** A board plus its player, wired to the same DOM, ready for a solution. */
export interface MountedBoard {
  board: HtmlBoard;
  player: SolutionPlayer;
}

export function mountBoard(host: HTMLElement, playerHost: HTMLElement, puzzle: Puzzle): MountedBoard {
  const board = new HtmlBoard(host, () => undefined);
  const blank = new ImageData(800, 800);
  board.setRobots(blank, boardOf(puzzle));
  board.setShowPhoto(false);
  board.setShowCoords(false);
  board.setTargets([], false);
  board.setTarget(puzzle.target.cell, puzzle.target.robot ?? "any");
  board.setMirrors(
    puzzle.mirrors.map((mirror) => ({
      x: mirror.cell.x,
      y: mirror.cell.y,
      left: mirror.lean === "left",
      colour: mirror.robot ?? "black",
    })),
  );

  const player = new SolutionPlayer(playerHost, board, () => boardOf(puzzle).robots);
  return { board, player };
}
