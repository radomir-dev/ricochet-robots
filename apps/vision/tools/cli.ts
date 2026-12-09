#!/usr/bin/env node
/**
 * Command line for the vision pipeline, so a photo can be turned into a board and a board into
 * moves without opening the page.
 *
 *   vision recognise <image> [--json]     the board read off a photo
 *   vision rectify <image|folder>...      the board alone, straightened, as an image
 *   vision solve <image|board.json>       the shortest route, in moves
 *   vision depths <folder>                the solution length of every photo in a folder
 *
 * Boards printed by `recognise` are the input `solve` accepts, so the two commands can be used
 * apart: recognise once, then solve the saved board as often as you like.
 */
import "../server/imageData";
import { mkdirSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, extname, join } from "node:path";
import { parsePuzzle } from "ricochet-robots-core";
import sharp from "sharp";
import { recogniseImage, type ScanResult } from "../server/scan";
import { parseBoardWithQuarters } from "../src/cv/boardParser";
import { detectBoardCorners } from "../src/cv/corners";
import { warp } from "../src/cv/homography";
import { QUARTERS, type Quarter } from "../src/cv/quarters";
import { rectify } from "../src/cv/rectify";
import { solverLink } from "../src/cv/shareLink";
import { puzzleOf } from "../src/browser/puzzle";
import type { Board } from "../src/solver/boardState";
import { refusal, solveWithKevin } from "./kevin";

const IMAGE = /\.(jpe?g|png|heic|webp)$/i;
const FORMATS = ["png", "webp", "jpg"] as const;

type Format = (typeof FORMATS)[number];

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

const WORK_SIZE = 800;

async function straighten(path: string): Promise<ImageData | null> {
  const { data, info } = await sharp(path).rotate().ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const source = {
    width: info.width,
    height: info.height,
    data: new Uint8ClampedArray(data),
    colorSpace: "srgb",
  } as ImageData;
  const quad = detectBoardCorners(source);
  if (!quad) return null;
  const warped = warp(source, quad, WORK_SIZE);
  return rectify(warped, parseBoardWithQuarters(warped).grid);
}

async function rectifyPhotos(paths: string[], out: string | undefined, format: Format): Promise<number> {
  const files = paths.flatMap((path) =>
    statSync(path, { throwIfNoEntry: false })?.isDirectory() ? imagesIn(path) : [path],
  );
  const single = out !== undefined && IMAGE.test(out);
  if (single && files.length > 1) {
    console.error("--out names one file, but more than one photo was given");
    return 2;
  }

  let failed = 0;
  for (const file of files) {
    const target = outputPath(file, out, format, single);

    const image = await straighten(file);
    if (!image) {
      console.error(`${basename(file)}: no board edges found`);
      failed += 1;
      continue;
    }

    mkdirSync(dirname(target), { recursive: true });
    await sharp(Buffer.from(image.data.buffer, image.data.byteOffset, image.data.byteLength), {
      raw: { width: image.width, height: image.height, channels: 4 },
    }).toFile(target);
    console.log(`${basename(file)} -> ${target}`);
  }
  return failed === 0 ? 0 : 1;
}

function outputPath(file: string, out: string | undefined, format: Format, single: boolean): string {
  const name = basename(file, extname(file));
  if (out === undefined) return join(dirname(file), `${name}-rectified.${format}`);
  return single ? out : join(out, `${name}.${format}`);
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
        board: {
          hWalls: saved.board.hWalls,
          vWalls: saved.board.vWalls,
          robots: saved.board.robots as Board["robots"],
        },
        quarters: saved.quarters,
        target,
      },
      quarters,
    ),
  );
  const link = solverLink(
    {
      hWalls: Uint16Array.from(saved.board.hWalls),
      vWalls: Uint16Array.from(saved.board.vWalls),
      robots: saved.board.robots as Board["robots"],
    },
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

interface Args {
  paths: string[];
  out: string | undefined;
  format: string;
  json: boolean;
}

function flags(rest: string[]): Args {
  const parsed: Args = { paths: [], out: undefined, format: "png", json: false };
  for (let index = 0; index < rest.length; index++) {
    const arg = rest[index];
    if (arg === "--json") parsed.json = true;
    else if (arg === "--out") parsed.out = rest[++index];
    else if (arg === "--format") parsed.format = rest[++index] ?? "";
    else if (!arg.startsWith("--")) parsed.paths.push(arg);
  }
  return parsed;
}

function isFormat(value: string): value is Format {
  return (FORMATS as readonly string[]).includes(value);
}

function usage(): never {
  console.error(
    [
      "usage:",
      "  vision recognise <image> [--json]",
      "  vision rectify <image|folder>... [--out <file|folder>] [--format png|webp|jpg]",
      "  vision solve <image|board.json> [--json]",
      "  vision depths <folder>",
    ].join("\n"),
  );
  process.exit(2);
}

async function main(argv: string[]): Promise<number> {
  const [command, ...rest] = argv;
  const { paths, out, format, json } = flags(rest);
  const target = paths[0];

  if (command === "rectify") {
    if (!paths.length || !isFormat(format)) usage();
    return rectifyPhotos(paths, out, format);
  }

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
