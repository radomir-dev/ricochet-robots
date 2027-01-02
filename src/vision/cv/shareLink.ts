import { hasWall, SIZE, type Board, type Cell, type RobotColor } from "../solver/boardState";
import { QUARTER_TARGETS } from "./quarterTargets";
import { rotateCell, type QuadrantSlot, type Quarter } from "./quarters";

const SOLVER_URL = "https://ricochetrobots.kevincox.ca/#s=";
const MIRROR_TAG = 0b0100_0000;
const LEAN_LEFT = 0b1000_0000;

const ROBOT_INDEX: Record<RobotColor, number> = { black: 0, red: 1, green: 2, yellow: 3, blue: 4 };

export interface BoardTarget {
  cell: Cell;
  colour: RobotColor | "any";
  label: string;
  /** Clockwise rotation of the quarter the symbol is printed in, in degrees. */
  rotation?: number;
}

/** The seventy target a board offers: four per quarter, rotated into place, plus the vortex. */
export function boardTargets(quarters: readonly Quarter[]): BoardTarget[] {
  const out: BoardTarget[] = [];
  quarters.forEach((quarter, slot) => {
    const entry = QUARTER_TARGETS[quarter.id];
    if (entry?.vortex) {
      const cell = rotateCell(entry.vortex.x, entry.vortex.y, slot as QuadrantSlot);
      out.push({ cell, colour: "any", label: "vortex", rotation: slot * 90 });
    }
  });
  if (out.length === 0) out.push({ cell: { x: 7, y: 7 }, colour: "any", label: "vortex" });
  quarters.forEach((quarter, slot) => {
    for (const target of QUARTER_TARGETS[quarter.id]?.targets ?? []) {
      const cell = rotateCell(target.x, target.y, slot as QuadrantSlot);
      out.push({
        cell,
        colour: target.colour,
        label: `${target.colour} ${target.shape}`,
        rotation: slot * 90,
      });
    }
  });
  return out;
}

const SOLVER_ROBOTS = ["black", "red", "green", "yellow", "blue"] as const;
const CENTRE: Cell[] = [
  { x: 7, y: 7 },
  { x: 8, y: 7 },
  { x: 7, y: 8 },
  { x: 8, y: 8 },
];

function sealedSpare(board: Board, mirrors: readonly { position: number }[], target: Cell): Cell | null {
  const taken = new Set<string>(mirrors.map((mirror) => mirror.position.toString(16)));
  for (const cell of Object.values(board.robots)) if (cell) taken.add(positionByte(cell).toString(16));
  taken.add(positionByte(target).toString(16));
  return (
    CENTRE.find((cell) => {
      if (taken.has(positionByte(cell).toString(16))) return false;
      return hasWall(board, cell, 0) && hasWall(board, cell, 1) && hasWall(board, cell, 2) && hasWall(board, cell, 3);
    }) ?? null
  );
}

export function solverLink(board: Board, quarters: readonly Quarter[], target?: BoardTarget | null): string | null {
  const chosen = target ?? boardTargets(quarters)[0];
  const mirrors = collectMirrors(quarters);
  const missing = SOLVER_ROBOTS.filter((color) => !board.robots[color]);
  if (missing.length > 1) return null;
  const spare = missing.length === 1 ? sealedSpare(board, mirrors, chosen.cell) : null;
  if (missing.length === 1 && !spare) return null;

  const bytes: number[] = [SIZE, SIZE];

  for (let x = 0; x < SIZE; x++) {
    let mask = 0;
    for (let row = 0; row <= SIZE; row++) if ((board.hWalls[row] >> x) & 1) mask |= 1 << (row & 15);
    pushWord(bytes, mask | 1);
  }
  for (let y = 0; y < SIZE; y++) {
    let mask = 0;
    for (let col = 0; col <= SIZE; col++) if ((board.vWalls[col] >> y) & 1) mask |= 1 << (col & 15);
    pushWord(bytes, mask | 1);
  }

  bytes.push(mirrors.length);
  for (const mirror of mirrors) {
    bytes.push(mirror.position, mirror.byte);
  }

  bytes.push(5);
  for (const color of SOLVER_ROBOTS) {
    bytes.push(positionByte(board.robots[color] ?? (spare as Cell)));
  }

  const targetRobot = chosen.colour === "any" ? 255 : ROBOT_INDEX[chosen.colour];
  bytes.push(positionByte(chosen.cell), targetRobot);
  return SOLVER_URL + toBase64Url(bytes);
}

function collectMirrors(quarters: readonly Quarter[]): Array<{ position: number; byte: number }> {
  const mirrors: Array<{ position: number; byte: number }> = [];

  quarters.forEach((quarter, slot) => {
    for (const mirror of quarter.mirrors) {
      const cell = rotateCell(mirror.x, mirror.y, slot as QuadrantSlot);
      const lean = (slot & 1) === 1 ? !mirror.left : mirror.left;
      mirrors.push({
        position: positionByte(cell),
        byte: MIRROR_TAG | (lean ? LEAN_LEFT : 0) | ROBOT_INDEX[mirror.color],
      });
    }
  });
  return mirrors.toSorted((a, b) => a.position - b.position);
}

function positionByte(cell: Cell): number {
  return ((cell.x & 15) << 4) | (cell.y & 15);
}

function pushWord(bytes: number[], value: number): void {
  bytes.push(value & 0xff, (value >> 8) & 0xff);
}

function toBase64Url(bytes: number[]): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Which printed glyph each detected symbol shape stands for. */
export const DETECTED_SHAPE: Record<string, string> = {
  triangle: "triangle",
  moon: "circle",
  planet: "square",
  star: "hex",
};

/**
 * Board cell of a printed symbol: find the quarter carrying that colour and
 * shape, then rotate its local cell into the board. Works whether or not the
 * symbol is visible — a robot may be standing on it.
 */
export function locateTarget(
  quarters: readonly Quarter[],
  colour: RobotColor | "any",
  shape: string,
): BoardTarget | null {
  if (shape === "vortex") {
    for (const [slot, quarter] of quarters.entries()) {
      const vortex = QUARTER_TARGETS[quarter.id]?.vortex;
      if (vortex) return { cell: rotateCell(vortex.x, vortex.y, slot as QuadrantSlot), colour: "any", label: "vortex" };
    }
    return { cell: { x: 7, y: 7 }, colour: "any", label: "vortex" };
  }

  const wanted = DETECTED_SHAPE[shape] ?? shape;
  for (const [slot, quarter] of quarters.entries()) {
    const target = QUARTER_TARGETS[quarter.id]?.targets.find(
      (candidate) => candidate.colour === colour && candidate.shape === wanted,
    );
    if (target) {
      const cell = rotateCell(target.x, target.y, slot as QuadrantSlot);
      return { cell, colour: target.colour, label: `${target.colour} ${target.shape}` };
    }
  }
  return null;
}
