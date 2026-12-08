/**
 * A board in a URL fragment, so a link opens the same board without the photo.
 *
 * Only what cannot be derived is stored: walls, robots, which quarter sits where, the centre
 * symbol and the chosen target. The mirrors and the seventy target marks are printed on the
 * quarters, so they come back from the quarter ids.
 */
import { QUARTERS, type Quarter } from "../cv/quarters";
import { boardMirrors } from "../cv/mirrorPath";
import { boardTargets } from "../cv/shareLink";
import type { CenterSymbol } from "../cv/centerSymbol";
import type { Board, Cell, RobotColor } from "../solver/boardState";

const COLOURS: RobotColor[] = ["black", "red", "green", "yellow", "blue"];
const SHAPES = ["moon", "triangle", "star", "planet", "vortex"] as const;
const SIZE = 16;
const VERSION = 1;

export interface BoardState {
  hWalls: number[];
  vWalls: number[];
  robots: Board["robots"];
  quarters: Array<{ id: string; color: string }>;
  centerSymbol: (CenterSymbol & { cell: Cell }) | null;
  chosen: number;
}

export function encodeBoard(state: BoardState): string {
  const bytes: number[] = [VERSION];
  for (const row of state.hWalls) pushWord(bytes, row);
  for (const col of state.vWalls) pushWord(bytes, col);
  for (const colour of COLOURS) bytes.push(position(state.robots[colour]));

  for (let slot = 0; slot < 4; slot++) {
    const quarter = state.quarters[slot];
    bytes.push(quarter ? slotOf(quarter.id) : 0xff);
  }

  const symbol = state.centerSymbol;
  bytes.push(symbol ? SHAPES.indexOf(symbol.shape as (typeof SHAPES)[number]) + 1 : 0);
  bytes.push(symbol ? colourOf(symbol.color) : 0xff);
  bytes.push(symbol ? position(symbol.cell) : 0xff);
  bytes.push(state.chosen);

  return base64url(bytes);
}

export function decodeBoard(text: string): BoardState | null {
  try {
    const bytes = fromBase64url(text);
    if (bytes[0] !== VERSION) return null;

    let at = 1;
    const hWalls = Array.from({ length: SIZE + 1 }, () => readWord(bytes, (at += 2) - 2));
    const vWalls = Array.from({ length: SIZE + 1 }, () => readWord(bytes, (at += 2) - 2));

    const robots: Board["robots"] = { black: null, red: null, green: null, yellow: null, blue: null };
    for (const colour of COLOURS) robots[colour] = cellAt(bytes[at++]!);

    const quarters: Array<{ id: string; color: string }> = [];
    for (let slot = 0; slot < 4; slot++) {
      const index = bytes[at++]!;
      const quarter = index === 0xff ? undefined : QUARTERS[index];
      if (quarter) quarters.push({ id: quarter.id, color: quarter.color });
    }

    const shape = bytes[at++]!;
    const symbolColour = bytes[at++]!;
    const symbolCell = bytes[at++]!;
    const centre =
      shape > 0 && symbolCell !== 0xff
        ? {
            shape: SHAPES[shape - 1]!,
            color: symbolColour === 0xff ? "vortex" : (COLOURS[symbolColour] ?? "vortex"),
            cell: cellAt(symbolCell)!,
          }
        : null;

    return { hWalls, vWalls, robots, quarters, centerSymbol: centre as BoardState["centerSymbol"], chosen: bytes[at] ?? 0 };
  } catch {
    return null;
  }
}

/** The same board as a scan would have produced, minus the photograph. */
export function scanOf(state: BoardState): {
  board: { hWalls: number[]; vWalls: number[]; robots: Board["robots"] };
  quarters: Quarter[];
  mirrors: Array<{ x: number; y: number; left: boolean; colour: RobotColor }>;
  targets: ReturnType<typeof boardTargets>;
} {
  const quarters = state.quarters
    .map((quarter) => QUARTERS.find((known) => known.id === quarter.id))
    .filter((quarter): quarter is Quarter => Boolean(quarter));

  return {
    board: { hWalls: state.hWalls, vWalls: state.vWalls, robots: state.robots },
    quarters,
    mirrors: [...boardMirrors(quarters).values()].map((mirror) => ({
      x: mirror.cell.x,
      y: mirror.cell.y,
      left: mirror.left,
      colour: mirror.colour,
    })),
    targets: boardTargets(quarters),
  };
}

function slotOf(id: string): number {
  return QUARTERS.findIndex((quarter) => quarter.id === id);
}

function colourOf(colour: string): number {
  if (colour === "vortex") return 0xff;
  const index = COLOURS.indexOf(colour as RobotColor);
  return index < 0 ? 0xff : index;
}

function position(cell: Cell | null | undefined): number {
  return cell ? cell.y * SIZE + cell.x : 0xff;
}

function cellAt(byte: number): Cell | null {
  if (byte === 0xff) return null;
  return { x: byte % SIZE, y: Math.floor(byte / SIZE) };
}

function pushWord(bytes: number[], value: number): void {
  bytes.push(value & 0xff, (value >> 8) & 0xff);
}

function readWord(bytes: number[], at: number): number {
  return (bytes[at] ?? 0) | ((bytes[at + 1] ?? 0) << 8);
}

function base64url(bytes: number[]): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64url(text: string): number[] {
  const padded = text.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(padded.padEnd(Math.ceil(padded.length / 4) * 4, "="));
  return [...binary].map((character) => character.charCodeAt(0));
}
