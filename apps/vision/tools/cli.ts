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
import { parsePuzzle } from "ricochet-robots-core";
import { recogniseImage, type ScanResult } from "../server/scan";
import { QUARTERS, type Quarter } from "../src/cv/quarters";
import { solverLink } from "../src/cv/shareLink";
import { puzzleOf } from "../src/browser/puzzle";
import type { Board } from "../src/solver/boardState";
import { refusal, solveWithKevin } from "./kevin";

const IMAGE = /\.(jpe?g|png|heic|webp)$/i;

type Recognised = Omit<ScanResult, "link" | "solution" | "warped">;

interface Route {
  depth: number;
  moves: string[];
  link: string | null;
  states?: number;
  refused?: string;
}

async function recognise(path: string): Promise<Recognised> {
  return recogniseImage(path);
}

function quartersOf(saved: Recognised): Quarter[] {
  return saved.quarters
    .map((quarter) => QUARTERS.find((known) => known.id === quarter.id))
    .filter((quarter): quarter is Quarter => Boolean(quarter));
}

function solveRecognised(saved: Recognised): Route {
  const quarters = quartersOf(saved);
  const target = saved.targets[saved.chosen];
  const puzzle = parsePuzzle(
    puzzleOf(
      {
        board: { hWalls: saved.board.hWalls, vWalls: saved.board.vWalls, robots: saved.board.robots as Board["robots"] },
        quarters: saved.quarters,
        target,
      },
      quarters,
    ),
  );
  const link = solverLink(
    { hWalls: Uint16Array.from(saved.board.hWalls), vWalls: Uint16Array.from(saved.board.vWalls), robots: saved.board.robots as Board["robots"] },
    quarters,
    target,
  );

  const refused = refusal(puzzle);
  if (refused) return { depth: -1, moves: [], link, refused };

  const answer = solveWithKevin(puzzle);
  if (!answer) return { depth: -1, moves: [], link, refused: "the engine returned nothing" };
  return {
    depth: answer.moves.length,
    moves: answer.moves.map((move) => `${move.robot} ${move.dir}`),
    link,
    states: answer.states,
  };
}

async function solveFile(path: string): Promise<Route> {
  if (extname(path).toLowerCase() === ".json") {
    return solveRecognised(JSON.parse(readFileSync(path, "utf8")) as Recognised);
  }
  return solveRecognised(await recognise(path));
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
    const board = { file: basename(target), ...(await recognise(target)) };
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
      console.log(`${basename(target)}: no solution (${result.refused ?? "unknown reason"})`);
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
      const name = basename(path, extname(path));
      try {
        const scan = await recognise(path);
        const robots = Object.values(scan.board.robots).filter(Boolean).length;
        const result = solveRecognised(scan);
        console.log(`${name}\t${result.depth < 0 ? `unresolved: ${result.refused}` : result.depth}\t${robots}`);
      } catch (error) {
        console.log(`${name}\tunresolved: ${error instanceof Error ? error.message : String(error)}\t0`);
      }
    }
    return 0;
  }

  usage();
  return 2;
}

function summarise(board: Recognised & { file: string }): string {
  const robots = Object.entries(board.board.robots)
    .filter(([, cell]) => cell)
    .map(([colour, cell]) => `${colour} (${cell!.x},${cell!.y})`)
    .join(", ");
  const pick = board.targets[board.chosen];
  return [
    `board: 16x16, corners ${board.corners.map(({ x, y }) => `${x},${y}`).join(" ")}`,
    `robots: ${robots}`,
    `mirrors: ${board.mirrors.length}`,
    `target: ${pick?.label ?? "unknown"} at ${pick?.cell.x},${pick?.cell.y}`,
  ].join("\n");
}

void main(process.argv.slice(2)).then((code) => {
  process.exitCode = code;
});
