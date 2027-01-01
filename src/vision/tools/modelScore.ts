import { SIZE } from "../solver/boardState";

export type Colour = "red" | "yellow" | "green" | "blue" | "black";

export interface BoardAnswer {
  robots: Partial<Record<Colour, string>>;
  center: { colour?: string; shape: string };
  quarters: string[]; // quarter colour per slot: top left, top right, bottom right, bottom left
  targets: Array<{ colour: string; shape: string; cell: string }>;
  vortex?: string;
}

export interface Tally {
  hits: number;
  near: number;
  total: number;
}

export type Score = Record<"robots" | "center" | "quarters" | "targets" | "vortex", Tally>;

export const CELL_PATTERN = /^[A-P](?:[1-9]|1[0-6])$/i;

export function cellName(x: number, y: number): string {
  return `${String.fromCharCode(65 + x)}${y + 1}`;
}

function parseCell(name: string | undefined): { x: number; y: number } | null {
  if (!name || !CELL_PATTERN.test(name)) return null;
  return { x: name.toUpperCase().charCodeAt(0) - 65, y: Number(name.slice(1)) - 1 };
}

function distance(a: string | undefined, b: string): number {
  const from = parseCell(a);
  const to = parseCell(b);
  return from && to ? Math.max(Math.abs(from.x - to.x), Math.abs(from.y - to.y)) : SIZE;
}

function cellTally(pairs: Array<[string | undefined, string]>): Tally {
  const distances = pairs.map(([got, want]) => distance(got, want));
  return {
    hits: distances.filter((d) => d === 0).length,
    near: distances.filter((d) => d === 1).length,
    total: distances.length,
  };
}

function exactTally(pairs: Array<[string | undefined, string]>): Tally {
  const hits = pairs.filter(([got, want]) => got?.toLowerCase() === want.toLowerCase()).length;
  return { hits, near: 0, total: pairs.length };
}

export function scoreAnswer(answer: Partial<BoardAnswer>, expected: BoardAnswer): Score {
  const colours = Object.keys(expected.robots) as Colour[];
  const targets = expected.targets.map((want): [string | undefined, string] => {
    const match = answer.targets?.find((one) => one.colour === want.colour && one.shape === want.shape);
    return [match?.cell, want.cell];
  });
  return {
    robots: cellTally(colours.map((colour) => [answer.robots?.[colour], expected.robots[colour]!])),
    center: exactTally([[`${answer.center?.colour ?? ""} ${answer.center?.shape ?? ""}`, centerLabel(expected)]]),
    quarters: exactTally(expected.quarters.map((want, slot) => [answer.quarters?.[slot], want])),
    targets: cellTally(targets),
    vortex: cellTally(expected.vortex ? [[answer.vortex, expected.vortex]] : []),
  };
}

function centerLabel({ center }: BoardAnswer): string {
  return `${center.colour ?? ""} ${center.shape}`;
}

export function add(a: Tally, b: Tally): Tally {
  return { hits: a.hits + b.hits, near: a.near + b.near, total: a.total + b.total };
}
