import { SIZE, type RobotColor } from "../solver/boardState";
import { rgbToHsv, type Hsv } from "./colorSpace";
import { QUARTER_TARGETS } from "./quarterTargets";
import { rotateCell, type QuadrantSlot, type Quarter } from "./quarters";

interface GridLines {
  xs: number[];
  ys: number[];
}

type Shares = Record<RobotColor, number>;

export interface CellColours {
  shares: Shares;
  hidden: boolean;
}

const HIDDEN_SHARE = 0.26;
const HIDDEN_BRIGHTNESS = 0.2;

export function cellColours(image: ImageData, { xs, ys }: GridLines): CellColours[] {
  const cells: CellColours[] = [];
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) cells.push(measure(image, xs[x], xs[x + 1], ys[y], ys[y + 1]));
  }
  return cells;
}

function measure(image: ImageData, x0: number, x1: number, y0: number, y1: number): CellColours {
  const counts: Shares = { red: 0, yellow: 0, green: 0, blue: 0, black: 0 };
  let total = 0;
  let brightness = 0;
  for (let y = Math.round(y0); y < Math.round(y1); y += 2) {
    for (let x = Math.round(x0); x < Math.round(x1); x += 2) {
      const at = (y * image.width + x) * 4;
      const hsv = rgbToHsv(image.data[at], image.data[at + 1], image.data[at + 2]);
      const colour = tint(hsv);
      if (colour) counts[colour]++;
      brightness += hsv.v;
      total++;
    }
  }
  const n = Math.max(1, total);
  const shares: Shares = {
    red: counts.red / n,
    yellow: counts.yellow / n,
    green: counts.green / n,
    blue: counts.blue / n,
    black: 0,
  };
  const piece = Math.max(shares.red, shares.yellow, shares.green, shares.blue) >= HIDDEN_SHARE;
  return { shares, hidden: piece || brightness / n < HIDDEN_BRIGHTNESS };
}

const TINTS: Array<{ colour: RobotColor; from: number; to: number }> = [
  { colour: "red", from: 340, to: 375 },
  { colour: "yellow", from: 38, to: 72 },
  { colour: "green", from: 80, to: 170 },
  { colour: "blue", from: 190, to: 260 },
];

function tint({ h, s, v }: Hsv): RobotColor | null {
  if (s < 0.15 || v < 0.3) return null;
  const hue = h < 20 ? h + 360 : h;
  return TINTS.find(({ from, to }) => hue >= from && hue <= to)?.colour ?? null;
}

export interface SymbolCheck {
  expected: RobotColor;
  cell: CellColours;
}

export function symbolChecks(cells: CellColours[], quarter: Quarter, slot: QuadrantSlot): SymbolCheck[] {
  const checks: SymbolCheck[] = [];
  for (const target of QUARTER_TARGETS[quarter.id]?.targets ?? []) {
    const { x, y } = rotateCell(target.x, target.y, slot);
    checks.push({ expected: target.colour, cell: cells[y * SIZE + x] });
  }
  return checks;
}

const PRESENT_SHARE = 0.012;

/** -1 when every visible symbol spot is empty, +1 when every one shows its colour, 0 when all are hidden. */
export function symbolAgreement(checks: SymbolCheck[]): number {
  const seen = checks.filter(({ cell }) => !cell.hidden);
  if (!seen.length) return 0;
  const hits = seen.filter(({ expected, cell }) => cell.shares[expected] >= PRESENT_SHARE).length;
  return (2 * hits) / seen.length - 1;
}
