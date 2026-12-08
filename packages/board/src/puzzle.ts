import { passage, type Direction, type Puzzle, type Robots } from "ricochet-robots-core";
import { HtmlBoard } from "./htmlBoard.js";
import { SolutionPlayer, type MoveStep } from "./solutionPlayer.js";
import type { Board, Cell } from "./types.js";

const ORDER: Array<keyof Robots> = ["black", "red", "green", "yellow", "blue"];

/** The puzzle as the renderer wants it: walls as numbers, and every robot either placed or not. */
export function boardOf(puzzle: Puzzle): Board {
  return {
    hWalls: puzzle.hWalls,
    vWalls: puzzle.vWalls,
    robots: { red: null, yellow: null, green: null, blue: null, black: null, ...puzzle.robots },
  };
}

/**
 * Turns a bare move list into the per-move positions the player animates, using the same rules
 * the referee replays, so nothing here is taken on trust from the solver.
 */
export function stepsOf(puzzle: Puzzle, moves: ReadonlyArray<{ robot: string; dir: string }>): MoveStep[] {
  let robots: Robots = { ...puzzle.robots };
  const steps: MoveStep[] = [];
  for (const move of moves) {
    const colour = move.robot as keyof Robots;
    const from = robots[colour];
    if (!from) break;
    const crossed = passage(puzzle, robots, colour, move.dir as Direction);
    if (crossed.length === 0) break;
    const to = crossed[crossed.length - 1];
    const path = [from, ...crossed]; // the player interpolates from path[0], so it starts where the piece stands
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

export interface MountedPuzzle {
  board: HtmlBoard;
  player: SolutionPlayer;
}

/** The board alone, for showing a puzzle before anything has been solved. */
export function mountBoard(host: HTMLElement, puzzle: Puzzle): HtmlBoard {
  const mounted = new HtmlBoard(host, () => undefined, undefined, undefined, puzzle.width);
  mounted.setRobots(new ImageData(800, 800), boardOf(puzzle));
  mounted.setShowPhoto(false);
  mounted.setTarget(puzzle.target.cell, puzzle.target.robot ?? "any");
  mounted.setMirrors(
    puzzle.mirrors.map((mirror) => ({
      x: mirror.cell.x,
      y: mirror.cell.y,
      left: mirror.lean === "left",
      colour: mirror.robot ?? "black",
    })),
  );
  return mounted;
}

/** A board and its player over the same puzzle, ready to be handed a solution. */
export function mountPuzzle(host: HTMLElement, playerHost: HTMLElement, puzzle: Puzzle): MountedPuzzle {
  const board = mountBoard(host, puzzle);
  const player = new SolutionPlayer(playerHost, board, () => boardOf(puzzle).robots);
  return { board, player };
}

export type { Cell };
