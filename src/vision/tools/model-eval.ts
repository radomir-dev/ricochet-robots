#!/usr/bin/env node
/**
 * Measures how well a vision model reads a board, against the photos you verified in the review page.
 *
 *   model-eval prepare <dir>   per verified photo: the straightened board with a labelled grid,
 *                              the expected answer, and the prompt to ask
 *   model-eval score <dir>     compares <dir>/answers/<photo>.json with <dir>/expected/<photo>.json
 *
 * The model itself is not called here: hand each image and the prompt to any model, save its JSON
 * reply as <dir>/answers/<photo>.json, then score.
 */
import "../server/imageData";
import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import type { CenterSymbol } from "../cv/centerSymbol";
import { QUARTERS } from "../cv/quarters";
import { boardTargets, DETECTED_SHAPE } from "../cv/shareLink";
import { recogniseImage } from "../server/scan";
import { ROOT } from "../server/store";
import { add, cellName, scoreAnswer, type BoardAnswer, type Colour, type Score, type Tally } from "./modelScore";

interface Note {
  verified?: boolean;
  corners?: Array<{ x: number; y: number }> | null;
  robots?: Partial<Record<Colour, { x: number; y: number } | null>> | null;
  center?: { colour: string; shape: string } | null;
  quarters?: string[] | null;
}

const PHOTO_DIRS = ["samples/board-games", "samples/custom"].map((dir) => path.join(ROOT, dir));

function verifiedPhotos(): Array<{ file: string; note: Note }> {
  const notes = JSON.parse(readFileSync(path.join(ROOT, "review-notes.json"), "utf8")) as Record<string, Note>;
  return Object.entries(notes)
    .filter(([file, note]) => note.verified && PHOTO_DIRS.some((dir) => existsSync(path.join(dir, file))))
    .map(([file, note]) => ({ file, note }));
}

async function expectedFor(file: string, note: Note): Promise<{ answer: BoardAnswer; png: Buffer }> {
  const dir = PHOTO_DIRS.find((one) => existsSync(path.join(one, file)))!;
  const read = await recogniseImage(path.join(dir, file), note.corners?.length === 4 ? note.corners : null);
  const robots: BoardAnswer["robots"] = {};
  for (const [colour, cell] of Object.entries({ ...read.board.robots, ...cleaned(note.robots) })) {
    if (cell) robots[colour as Colour] = cellName(cell.x, cell.y);
  }
  const symbol = read.centerSymbol as CenterSymbol | null;
  const centre = note.center
    ? { colour: note.center.colour, shape: note.center.shape }
    : symbol
      ? { colour: symbol.color === "vortex" ? undefined : symbol.color, shape: symbol.shape }
      : { colour: undefined, shape: "vortex" };
  const shape = centre.shape;
  const quarters =
    note.quarters?.length === 4
      ? note.quarters.map((id) => id.split("-")[0]!)
      : read.quarters.map((q) => q.id.split("-")[0]!);
  const ids = note.quarters?.length === 4 ? note.quarters : read.quarters.map((q) => q.id);
  const targets = boardTargets(ids.map((id) => QUARTERS.find((q) => q.id === id)!).filter(Boolean));
  const vortex = targets.find((target) => target.label === "vortex");
  return {
    png: Buffer.from(read.warped.replace(/^data:[^,]*,/, ""), "base64"),
    answer: {
      robots,
      center: { colour: shape === "vortex" ? undefined : centre.colour, shape: DETECTED_SHAPE[shape] ?? shape },
      quarters,
      targets: targets
        .filter((target) => target.label !== "vortex")
        .map((target) => {
          const [colour, glyph] = target.label.split(" ");
          return { colour, shape: glyph, cell: cellName(target.cell.x, target.cell.y) };
        }),
      vortex: vortex ? cellName(vortex.cell.x, vortex.cell.y) : undefined,
    },
  };
}

function cleaned(robots: Note["robots"]): Record<string, { x: number; y: number }> {
  return Object.fromEntries(Object.entries(robots ?? {}).filter(([, cell]) => cell)) as never;
}

async function labelled(png: Buffer): Promise<Buffer> {
  const pad = 36;
  const side = 800;
  const step = side / 16;
  const lines = Array.from({ length: 17 }, (_, i) => {
    const at = pad + i * step;
    return `<line x1="${at}" y1="${pad}" x2="${at}" y2="${pad + side}" stroke="#0a7" stroke-width="1" opacity=".6"/><line x1="${pad}" y1="${at}" x2="${pad + side}" y2="${at}" stroke="#0a7" stroke-width="1" opacity=".6"/>`;
  }).join("");
  const names = Array.from({ length: 16 }, (_, i) => {
    const mid = pad + (i + 0.5) * step;
    return `<text x="${mid}" y="24" text-anchor="middle" font-size="20" font-family="sans-serif">${String.fromCharCode(65 + i)}</text><text x="18" y="${mid + 7}" text-anchor="middle" font-size="20" font-family="sans-serif">${i + 1}</text>`;
  }).join("");
  const svg = `<svg width="${side + pad}" height="${side + pad}" xmlns="http://www.w3.org/2000/svg">${lines}${names}</svg>`;
  return sharp({ create: { width: side + pad, height: side + pad, channels: 3, background: "white" } })
    .composite([
      { input: await sharp(png).resize(side, side).toBuffer(), left: pad, top: pad },
      { input: Buffer.from(svg) },
    ])
    .png()
    .toBuffer();
}

const PROMPT = `The image is one photographed Ricochet Robots board, straightened, with a labelled grid: columns A-P left to right, rows 1-16 top to bottom.
Answer with JSON only, in this shape, with a cell like "F7" wherever a cell is asked:
{"robots":{"red":"F7","yellow":"…","green":"…","blue":"…","black":"…"},
 "center":{"colour":"yellow","shape":"triangle"},
 "quarters":["red","yellow","blue","green"],
 "targets":[{"colour":"red","shape":"triangle","cell":"B2"}],
 "vortex":"N8"}
robots: the cell each coloured piece stands on (omit one that is not on the board).
center: the symbol on the token in the middle; colour red|yellow|green|blue and shape circle|triangle|hex|square, or {"shape":"vortex"} for the multicoloured swirl.
quarters: the colour of each of the four 8x8 quarters, in the order top left, top right, bottom right, bottom left; a quarter's colour is the colour of the triangle printed in it.
targets: every printed coloured symbol on the board (four per quarter), with its colour, shape and cell, even where a piece stands on it.
vortex: the cell of the multicoloured swirl printed on the board outside the middle block.`;

async function prepare(dir: string): Promise<void> {
  mkdirSync(path.join(dir, "expected"), { recursive: true });
  mkdirSync(path.join(dir, "answers"), { recursive: true });
  writeFileSync(path.join(dir, "prompt.md"), `${PROMPT}\n`);
  for (const { file, note } of verifiedPhotos()) {
    const stem = file.replace(/\.[^.]+$/, "");
    // oxlint-disable-next-line no-await-in-loop
    const { answer, png } = await expectedFor(file, note);
    // oxlint-disable-next-line no-await-in-loop
    writeFileSync(path.join(dir, `${stem}.png`), await labelled(png));
    writeFileSync(path.join(dir, "expected", `${stem}.json`), `${JSON.stringify(answer, null, 2)}\n`);
    console.log(stem);
  }
}

function line(name: string, tally: Tally): string {
  const share = tally.total ? Math.round((100 * tally.hits) / tally.total) : 0;
  return `${name.padEnd(10)} ${String(tally.hits).padStart(4)}/${tally.total}  ${String(share).padStart(3)}%  (+${tally.near} one cell off)`;
}

function score(dir: string): void {
  const totals = {} as Score;
  let photos = 0;
  for (const name of readdirSync(path.join(dir, "expected")).toSorted()) {
    const answerFile = path.join(dir, "answers", name);
    if (!existsSync(answerFile)) continue;
    const expected = JSON.parse(readFileSync(path.join(dir, "expected", name), "utf8")) as BoardAnswer;
    const result = scoreAnswer(JSON.parse(readFileSync(answerFile, "utf8")) as Partial<BoardAnswer>, expected);
    photos += 1;
    for (const key of Object.keys(result) as Array<keyof Score>) {
      totals[key] = add(totals[key] ?? { hits: 0, near: 0, total: 0 }, result[key]);
    }
  }
  console.log(`${photos} answered photos`);
  for (const key of Object.keys(totals) as Array<keyof Score>) console.log(line(key, totals[key]));
}

const [command, dir] = process.argv.slice(2);
if (!dir || (command !== "prepare" && command !== "score")) {
  console.log("usage: model-eval prepare|score <dir>");
  process.exit(1);
}
await (command === "prepare" ? prepare(dir) : Promise.resolve(score(dir)));
