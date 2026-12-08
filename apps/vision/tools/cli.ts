#!/usr/bin/env node
/**
 * Command line for the vision pipeline, so a photo can be turned into a board and a board into
 * moves without opening the page.
 *
 *   vision recognise <image> [--json]     the board read off a photo
 *   vision solve <image|board.json>       the shortest route, in moves
 *   vision depths <folder>                the solution length of every photo in a folder
 *
 * Boards printed by `recognise` are the input `solve` accepts, so the two commands can be used
 * apart: recognise once, then solve the saved board as often as you like.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { basename, extname, join } from "node:path";
import { scanImage, type ScanResult } from "../server/scan";
import { solveBoard } from "../server/solve";
import { QUARTERS } from "../src/cv/quarters";
import type { Board } from "../src/solver/boardState";

const COLOURS = ["black", "red", "green", "yellow", "blue"];
const IMAGE = /\.(jpe?g|png|heic|webp)$/i;

interface Recognised {
  file: string;
  board: ScanResult["board"];
  quarters: ScanResult["quarters"];
  centerSymbol: ScanResult["centerSymbol"];
  mirrors: ScanResult["mirrors"];
  targets: ScanResult["targets"];
  chosen: number;
  corners: ScanResult["corners"];
}

interface Route {
  depth: number;
  moves: string[];
  link: string | null;
  states?: number;
}

async function recognise(path: string): Promise<Recognised> {
  const scan = await scanImage(path);
  return {
    file: basename(path),
    board: scan.board,
    quarters: scan.quarters,
    centerSymbol: scan.centerSymbol,
    mirrors: scan.mirrors,
    targets: scan.targets,
    chosen: scan.chosen,
    corners: scan.corners,
  };
}

function route(link: string | null, solution: unknown): Route {
  const { moves = 0, steps = [], visitedStates } = (solution ?? {}) as {
    moves?: number;
    steps?: Array<{ robot: number; direction: string }>;
    visitedStates?: number;
  };
  return {
    depth: moves,
    moves: steps.map((step) => `${COLOURS[step.robot] ?? step.robot} ${step.direction}`),
    link,
    states: visitedStates,
  };
}

/** `solve` on a board printed by `recognise`. */
async function solveBoardFile(path: string): Promise<Route> {
  const saved = JSON.parse(readFileSync(path, "utf8")) as Recognised;
  const quarters = saved.quarters
    .map((quarter) => QUARTERS.find((known) => known.id === quarter.id))
    .filter((quarter): quarter is (typeof QUARTERS)[number] => Boolean(quarter));
  const board = {
    hWalls: Uint16Array.from(saved.board.hWalls),
    vWalls: Uint16Array.from(saved.board.vWalls),
    robots: saved.board.robots as Board["robots"],
  };
  const solved = (await solveBoard({
    board,
    quarters,
    target: saved.targets[saved.chosen],
  })) as { link: string | null; solution: unknown };
  return route(solved.link, solved.solution);
}

async function solveFile(path: string): Promise<Route> {
  if (extname(path).toLowerCase() === ".json") return solveBoardFile(path);
  const scan = await scanImage(path);
  return route(scan.link, scan.solution);
}

function imagesIn(folder: string): string[] {
  return readdirSync(folder)
    .filter((name) => IMAGE.test(name))
    .map((name) => join(folder, name))
    .filter((path) => statSync(path).isFile())
    .sort();
}

function usage(): never {
  console.error(
    [
      "usage:",
      "  vision recognise <image> [--json]",
      "  vision solve <image|board.json> [--json]",
      "  vision depths <folder>",
    ].join("\n"),
  );
  process.exit(2);
}

async function main(argv: string[]): Promise<number> {
  const [command, ...rest] = argv;
  const paths = rest.filter((arg) => !arg.startsWith("--"));
  const json = rest.includes("--json");
  const target = paths[0];

  if (command === "recognise") {
    if (!target) usage();
    const board = await recognise(target);
    console.log(json ? JSON.stringify(board, null, 2) : summarise(board));
    return 0;
  }

  if (command === "solve") {
    if (!target) usage();
    const result = await solveFile(target);
    if (json) {
      console.log(JSON.stringify(result, null, 2));
      return 0;
    }
    if (result.depth < 0) {
      console.log(`${basename(target)}: no solution found`);
      return 1;
    }
    console.log(`${basename(target)}: ${result.depth} moves`);
    result.moves.forEach((move, index) => console.log(`  ${index + 1}. ${move}`));
    if (result.link) console.log(`  ${result.link}`);
    return 0;
  }

  if (command === "depths") {
    if (!target) usage();
    for (const path of imagesIn(target)) {
      try {
        const scan = await scanImage(path);
        const result = route(scan.link, scan.solution);
        const robots = Object.values(scan.board.robots).filter(Boolean).length;
        console.log(`${basename(path, extname(path))}\t${result.depth < 0 ? "unresolved" : result.depth}\t${robots}`);
      } catch (error) {
        console.log(`${basename(path, extname(path))}\tunresolved: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    return 0;
  }

  usage();
  return 2;
}

function summarise(board: Recognised): string {
  const robots = Object.entries(board.board.robots)
    .filter(([, cell]) => cell)
    .map(([colour, cell]) => `${colour} (${cell!.x},${cell!.y})`)
    .join(", ");
  return [
    `board: 16x16, corners ${board.corners.map(({ x, y }) => `${x},${y}`).join(" ")}`,
    `robots: ${robots}`,
    `mirrors: ${board.mirrors.length}`,
    `target: ${board.targets[board.chosen]?.label ?? "unknown"} at ${board.targets[board.chosen]?.cell.x},${board.targets[board.chosen]?.cell.y}`,
  ].join("\n");
}

void main(process.argv.slice(2)).then((code) => {
  process.exitCode = code;
});
