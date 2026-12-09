/**
 * A board in a URL fragment, so a link opens the same board without the photo.
 *
 * Only what cannot be derived is stored. Every official board is four stock quarter tiles, and
 * the walls, the mirrors and the seventy target marks are all printed on those tiles, so the
 * four tile ids are the whole board — sixteen tiles fit in one nibble each, two bytes for all four.
 *
 * Version 1 stored the walls as well; the decoder still reads it, so links already shared keep
 * working. They are only a hundred characters longer.
 */
import { QUARTERS, applyQuarter, type QuadrantSlot, type Quarter } from "../cv/quarters";
import { boardMirrors } from "../cv/mirrorPath";
import { boardTargets } from "../cv/shareLink";
import type { CenterSymbol } from "../cv/centerSymbol";
import type { Board, Cell, RobotColor } from "../solver/boardState";

const COLOURS: RobotColor[] = ["black", "red", "green", "yellow", "blue"];
const SHAPES = ["moon", "triangle", "star", "planet", "vortex"] as const;
/** The glyphs the tiles print, in the names the centre marker uses. */
const GLYPHS: Record<string, (typeof SHAPES)[number]> = {
  circle: "moon",
  triangle: "triangle",
  hex: "star",
  square: "planet",
};
const SIZE = 16;
const VERSION = 2;
const LEGACY = 1;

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

  // Four tiles, five bits each (sixteen tiles plus "empty"), so twenty bits over three bytes.
  const tiles = Array.from({ length: 4 }, (_, slot) => slotOf(state.quarters[slot]?.id));
  const packed = tiles[0]! | (tiles[1]! << 5) | (tiles[2]! << 10) | (tiles[3]! << 15);
  bytes.push(packed & 0xff, (packed >> 8) & 0xff, (packed >> 16) & 0xff);

  for (const colour of COLOURS) bytes.push(position(state.robots[colour]));

  const target = state.chosen >= 0 ? boardTargets(quartersOf(state))[state.chosen] : undefined;
  bytes.push(target ? position(target.cell) : 0xff, target ? colourOf(target.colour) : 0xff);

  return base64url(bytes);
}

export function decodeBoard(text: string): BoardState | null {
  try {
    const bytes = fromBase64url(text);
    if (bytes[0] === LEGACY) return decodeLegacy(bytes);
    if (bytes[0] !== VERSION) return null;

    const packed = bytes[1]! | (bytes[2]! << 8) | (bytes[3]! << 16);
    const quarters: Array<{ id: string; color: string }> = [];
    for (let slot = 0; slot < 4; slot++) {
      const index = (packed >> (slot * 5)) & 0x1f;
      const quarter = index >= QUARTERS.length ? undefined : QUARTERS[index];
      if (quarter) quarters.push({ id: quarter.id, color: quarter.color });
    }

    const robots: Board["robots"] = { black: null, red: null, green: null, yellow: null, blue: null };
    for (let slot = 0; slot < COLOURS.length; slot++) robots[COLOURS[slot]!] = cellAt(bytes[4 + slot]!);

    const target = cellAt(bytes[9]!);
    const colour = bytes[10] === 0xff ? "any" : (COLOURS[bytes[10]!] ?? "any");
    const quartersOfBoard = quartersOf({ quarters, centerSymbol: null, chosen: 0 } as BoardState);
    const targets = boardTargets(quartersOfBoard);
    const chosen = target
      ? Math.max(
          0,
          targets.findIndex((mark) => mark.cell.x === target.x && mark.cell.y === target.y && mark.colour === colour),
        )
      : 0;

    return {
      hWalls: wallsOf(quartersOfBoard).hWalls,
      vWalls: wallsOf(quartersOfBoard).vWalls,
      robots,
      quarters,
      centerSymbol: symbolOf(targets[chosen]),
      chosen,
    };
  } catch {
    return null;
  }
}

/** Version 1 carried the walls and the centre symbol; kept so old links still open. */
function decodeLegacy(bytes: number[]): BoardState {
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

  return {
    hWalls,
    vWalls,
    robots,
    quarters,
    centerSymbol: centre as BoardState["centerSymbol"],
    chosen: bytes[at] ?? 0,
  };
}

/** The same board as a scan would have produced, minus the photograph. */
export function scanOf(state: BoardState): {
  board: { hWalls: number[]; vWalls: number[]; robots: Board["robots"] };
  quarters: Quarter[];
  mirrors: Array<{ x: number; y: number; left: boolean; colour: RobotColor }>;
  targets: ReturnType<typeof boardTargets>;
} {
  const quarters = quartersOf(state);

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

function quartersOf(state: Pick<BoardState, "quarters">): Quarter[] {
  return state.quarters
    .map((quarter) => QUARTERS.find((known) => known.id === quarter.id))
    .filter((quarter): quarter is Quarter => Boolean(quarter));
}

/** Every wall on the board is printed on a tile, so the four ids rebuild all of them. */
function wallsOf(quarters: Quarter[]): { hWalls: number[]; vWalls: number[] } {
  const board: Board = {
    hWalls: new Uint16Array(SIZE + 1),
    vWalls: new Uint16Array(SIZE + 1),
    robots: {} as Board["robots"],
  };
  quarters.forEach((quarter, slot) => applyQuarter(board, quarter, slot as QuadrantSlot));
  return { hWalls: Array.from(board.hWalls), vWalls: Array.from(board.vWalls) };
}

/** The marker the scanner would have drawn on that target, rebuilt from its label. */
function symbolOf(target: ReturnType<typeof boardTargets>[number] | undefined): BoardState["centerSymbol"] {
  if (!target) return null;
  const glyph = target.label === "vortex" ? "vortex" : target.label.split(" ")[1];
  return {
    shape: (glyph === "vortex" ? "vortex" : (GLYPHS[glyph ?? ""] ?? "planet")) as CenterSymbol["shape"],
    color: (target.colour === "any" || target.colour === "black" ? "vortex" : target.colour) as CenterSymbol["color"],
    cell: target.cell,
  };
}

function slotOf(id: string | undefined): number {
  if (!id) return 0x1f;
  const index = QUARTERS.findIndex((quarter) => quarter.id === id);
  return index < 0 ? 0x1f : index;
}

function colourOf(colour: string): number {
  if (colour === "any") return 0xff;
  const index = COLOURS.indexOf(colour as RobotColor);
  return index < 0 ? 0xff : index;
}

function position(cell: Cell | null | undefined): number {
  return cell ? cell.y * SIZE + cell.x : 0xff;
}

function cellAt(byte: number): Cell | null {
  if (byte === 0xff || byte === undefined) return null;
  return { x: byte % SIZE, y: Math.floor(byte / SIZE) };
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
