import { ROBOT_COLORS, SIZE, type Board, type Cell, type RobotColor } from "../solver/boardState";
import { rgbToHsv } from "./colorSpace";

const ROBOT_SHARE = 0.26;
const RAW_BLUE_SHARE = 0.6;
const MIN_BLACK_SHARE = 0.2;
const BLACK_COLOUR_LIMIT = 0.06;
const DARK_SHARE = 0.4;
const DARK_VALUE = 0.3;
const NEUTRAL_SHARE = 0.9;
const NEUTRAL_RATIO = 0.7;

interface Candidate {
  x: number;
  y: number;
  share: number;
}

const DARK_FALLBACK_COLOURS = ["black", "blue", "green"] as const;

export function findRobots(image: ImageData, avoid: Cell[] = []): Board["robots"] {
  const plain = detect(image, 1);
  const robots = countRobots(plain.robots) === 5 ? plain.robots : mergeLifted(image, plain.robots);
  const missing = DARK_FALLBACK_COLOURS.filter((colour) => !robots[colour]);
  if (countRobots(robots) !== 4 || missing.length !== 1) {
    if (countRobots(robots) !== 3 || missing.length !== 2 || !missing.includes("black")) return robots;
    const pair = darkestPair(plain.cells, robots, avoid);
    if (!pair) return robots;
    const other = missing.find((colour) => colour !== "black")!;
    return { ...robots, [other]: pair[0], black: pair[1] };
  }

  // A dark piece can lose its colour, so with the other four robots placed the missing
  // black, blue or green one is the cell far darker than the board around it.
  const guess = darkestCell(plain.cells, robots, avoid);
  if (guess) return { ...robots, [missing[0]]: guess };
  if (missing[0] !== "black") return robots;
  const neutral = plain.neutrals.find((spot) => !isTaken(robots, spot));
  return neutral ? { ...robots, black: { x: neutral.x, y: neutral.y } } : robots;
}

function mergeLifted(image: ImageData, robots: Board["robots"]): Board["robots"] {
  // Dim photos lose colour, so retry lifted only when the first pass came up short.
  const boost = brightnessBoost(image);
  return boost > 1 ? { ...robots, ...detect(image, boost).robots } : robots;
}

function countRobots(robots: Board["robots"]): number {
  return ROBOT_COLORS.filter((colour) => robots[colour] !== null).length;
}

interface DarkCell {
  x: number;
  y: number;
  mean: number;
}

interface Detection {
  robots: Board["robots"];
  cells: DarkCell[];
  neutrals: Candidate[];
}

interface ReadCell {
  x: number;
  y: number;
  stats: CellStats;
}

function isTaken(robots: Board["robots"], spot: { x: number; y: number }): boolean {
  return ROBOT_COLORS.some((colour) => {
    const cell = robots[colour];
    return cell?.x === spot.x && cell.y === spot.y;
  });
}

function readCells(image: ImageData, boost: number): { read: ReadCell[]; cells: DarkCell[] } {
  const cell = image.width / SIZE;
  const read: ReadCell[] = [];
  const cells: DarkCell[] = [];
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (isCenterCell(x, y)) continue;
      const stats = cellStats(image, x * cell, (x + 1) * cell, y * cell, (y + 1) * cell, boost);
      read.push({ x, y, stats });
      cells.push({ x, y, mean: stats.innerMean });
    }
  }
  return { read, cells };
}

function pickNeutrals(read: ReadCell[], taken: Set<string>, median: number): Candidate[] {
  const neutrals = read
    .filter(({ x, y, stats }) => !taken.has(`${x},${y}`) && neutralBlack(stats, median))
    .map(({ x, y, stats }) => ({ x, y, share: stats.neutralShare }));
  return neutrals.toSorted((a, b) => b.share - a.share);
}

function detect(image: ImageData, boost: number): Detection {
  const robots: Board["robots"] = { red: null, yellow: null, green: null, blue: null, black: null };
  const candidates: Record<RobotColor, Candidate[]> = { red: [], yellow: [], green: [], blue: [], black: [] };
  const { read, cells } = readCells(image, boost);
  for (const { x, y, stats } of read) collectColourCandidates(candidates, stats, x, y);
  for (const colour of ["red", "yellow", "green", "blue"] as const) {
    robots[colour] = standingCell(candidates[colour]);
  }
  const taken = new Set<string>();
  for (const colour of ["red", "yellow", "green", "blue"] as const) {
    const spot = robots[colour];
    if (spot) taken.add(`${spot.x},${spot.y}`);
  }
  for (const { x, y, stats } of read) {
    if (!taken.has(`${x},${y}`)) collectBlackCandidates(candidates.black, stats, x, y);
  }
  robots.black = standingCell(candidates.black);
  return { robots, cells, neutrals: pickNeutrals(read, taken, medianMean(cells)) };
}

const DARKEST_MEAN = 0.12;
const DARKEST_MARGIN = 0.6;
const DIMMEST_MEAN = 0.3;
const DIMMEST_MARGIN = 0.8;

function darkestCell(cells: DarkCell[], robots: Board["robots"], avoid: Cell[]): { x: number; y: number } | null {
  const taken = new Set<string>([
    ...ROBOT_COLORS.map((colour) => robots[colour])
      .filter((cell) => cell !== null)
      .map((cell) => `${cell.x},${cell.y}`),
    ...avoid.map((cell) => `${cell.x},${cell.y}`),
  ]);
  const [best, second] = cells.filter((cell) => !taken.has(`${cell.x},${cell.y}`)).toSorted((a, b) => a.mean - b.mean);
  if (!best) return null;
  const spot = { x: best.x, y: best.y };
  if (best.mean < DARKEST_MEAN && (!second || best.mean < second.mean * DARKEST_MARGIN)) return spot;
  // A piece leaning against the border is half in the frame, so it never gets as dark as one in the open.
  if (best.mean < DIMMEST_MEAN && (!second || best.mean < second.mean * DIMMEST_MARGIN)) return spot;
  return null;
}

function darkestPair(cells: DarkCell[], robots: Board["robots"], avoid: Cell[]): [Cell, Cell] | null {
  const taken = new Set<string>([
    ...ROBOT_COLORS.map((colour) => robots[colour])
      .filter((cell) => cell !== null)
      .map((cell) => `${cell.x},${cell.y}`),
    ...avoid.map((cell) => `${cell.x},${cell.y}`),
  ]);
  const [first, second] = cells.filter((cell) => !taken.has(`${cell.x},${cell.y}`)).toSorted((a, b) => a.mean - b.mean);
  if (!first || !second || first.mean >= DARKEST_MEAN || second.mean >= DIMMEST_MEAN) return null;
  return [
    { x: first.x, y: first.y },
    { x: second.x, y: second.y },
  ];
}

function medianMean(cells: DarkCell[]): number {
  const sorted = cells.map((cell) => cell.mean).toSorted((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

function collectColourCandidates(
  candidates: Record<RobotColor, Candidate[]>,
  stats: CellStats,
  x: number,
  y: number,
): void {
  for (const colour of ["red", "yellow", "green", "blue"] as const) {
    const share = stats.shares[colour];
    if (colour === "blue" && stats.rawBlue >= RAW_BLUE_SHARE) {
      candidates.blue.push({ x, y, share: Math.max(share, stats.rawBlue) });
    } else if (share >= ROBOT_SHARE) {
      candidates[colour].push({ x, y, share });
    }
  }
}

function collectBlackCandidates(list: Candidate[], stats: CellStats, x: number, y: number): void {
  if (stats.innerDark >= MIN_BLACK_SHARE && stats.darkShare >= DARK_SHARE && stats.innerColour <= BLACK_COLOUR_LIMIT) {
    list.push({ x, y, share: stats.innerDark });
  }
}

function neutralBlack(stats: CellStats, median: number): boolean {
  return (
    stats.neutralShare >= NEUTRAL_SHARE &&
    stats.innerColour <= BLACK_COLOUR_LIMIT &&
    stats.innerMean < median * NEUTRAL_RATIO
  );
}

/**
 * A robot seen at an angle covers its own cell and the one behind it, and the
 * silhouette is bigger up the board. When two filled cells stack vertically in
 * the same column, the lower one holds the feet, so it wins; otherwise the
 * strongest cell is the robot.
 */
function standingCell(list: Candidate[]): { x: number; y: number } | null {
  if (!list.length) return null;
  const byKey = new Map(list.map((candidate) => [keyOf(candidate), candidate]));
  const best = lowestReachable(
    list.reduce((a, b) => (b.share > a.share ? b : a)),
    byKey,
  );
  return { x: best.x, y: best.y };
}

function keyOf({ x, y }: Candidate): string {
  return `${x},${y}`;
}

function lowestReachable(start: Candidate, byKey: Map<string, Candidate>): Candidate {
  const walked = new Set<string>();
  let best = start;
  while (!walked.has(keyOf(best))) {
    walked.add(keyOf(best));
    const below = belowOf(best, byKey);
    if (!below) return best;
    best = below;
  }
  return best;
}

function belowOf(best: Candidate, byKey: Map<string, Candidate>): Candidate | null {
  const below = byKey.get(`${best.x},${best.y + 1}`);
  return below && below.share >= best.share * 0.35 ? below : null;
}

function isCenterCell(x: number, y: number): boolean {
  return (x === 7 || x === 8) && (y === 7 || y === 8);
}

interface CellStats {
  shares: Record<RobotColor, number>;
  rawBlue: number;
  darkShare: number;
  neutralShare: number;
  innerDark: number;
  innerColour: number;
  innerMean: number;
}

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

interface InnerStats {
  total: number;
  sum: number;
  colour: number;
  blue: number;
  dark: number;
  neutral: number;
}

/** Dim photos lose the colour thresholds; lift the value channel back before classifying. */
function brightnessBoost(image: ImageData): number {
  let sum = 0;
  let count = 0;
  for (let y = 0; y < image.height; y += 8) {
    for (let x = 0; x < image.width; x += 8) {
      sum += sample(image, x, y).v;
      count += 1;
    }
  }
  const mean = sum / Math.max(1, count);
  return mean < 0.4 ? Math.min(2.6, 0.45 / Math.max(mean, 0.12)) : 1;
}

function cellStats(
  image: ImageData,
  left: number,
  right: number,
  top: number,
  bottom: number,
  boost: number,
): CellStats {
  const box = { left, right, top, bottom };
  const inner = innerBox(box);
  const counts = colourCounts(image, box, boost);
  const tally = innerStats(image, box, inner, boost);
  const innerTotal = Math.max(1, tally.total);
  const innerMean = tally.sum / innerTotal;
  const innerDark = countDark(image, box, inner, boost, innerMean);
  return {
    shares: {
      red: counts.counts.red / Math.max(1, counts.total),
      yellow: counts.counts.yellow / Math.max(1, counts.total),
      green: counts.counts.green / Math.max(1, counts.total),
      blue: counts.counts.blue / Math.max(1, counts.total),
      black: 0,
    },
    rawBlue: tally.blue / innerTotal,
    darkShare: tally.dark / innerTotal,
    neutralShare: tally.neutral / innerTotal,
    innerDark: innerDark / innerTotal,
    innerColour: tally.colour / innerTotal,
    innerMean,
  };
}

function innerBox({ left, right, top, bottom }: Box): Box {
  const width = right - left;
  const height = bottom - top;
  return {
    left: left + width * 0.22,
    right: right - width * 0.22,
    top: top + height * 0.22,
    bottom: bottom - height * 0.22,
  };
}

function inside(x: number, y: number, box: Box): boolean {
  return x >= box.left && x < box.right && y >= box.top && y < box.bottom;
}

function colourCounts(
  image: ImageData,
  box: Box,
  boost: number,
): { counts: Record<RobotColor, number>; total: number } {
  const counts: Record<RobotColor, number> = { red: 0, yellow: 0, green: 0, blue: 0, black: 0 };
  let total = 0;
  for (let y = Math.round(box.top); y < Math.round(box.bottom); y += 2) {
    for (let x = Math.round(box.left); x < Math.round(box.right); x += 2) {
      const { h, s, v } = sample(image, x, y);
      const colour = classify(h, s, v * boost);
      total++;
      if (colour) counts[colour]++;
    }
  }
  return { counts, total };
}

function innerStats(image: ImageData, box: Box, inner: Box, boost: number): InnerStats {
  const tally: InnerStats = { total: 0, sum: 0, colour: 0, blue: 0, dark: 0, neutral: 0 };
  for (let y = Math.round(box.top); y < Math.round(box.bottom); y += 2) {
    for (let x = Math.round(box.left); x < Math.round(box.right); x += 2) {
      if (inside(x, y, inner)) addInnerSample(tally, sample(image, x, y), boost);
    }
  }
  return tally;
}

function addInnerSample(tally: InnerStats, { h, s, v }: { h: number; s: number; v: number }, boost: number): void {
  tally.total++;
  tally.sum += v;
  if (classify(h, s, v * boost)) tally.colour++;
  if (isRawBlue(h, s, v)) tally.blue++;
  if (v < DARK_VALUE) tally.dark++;
  if (isNeutral(s, v)) tally.neutral++;
}

// Black sits far below the cell it stands in; a fixed threshold breaks on dim photos.
function countDark(image: ImageData, box: Box, inner: Box, boost: number, innerMean: number): number {
  let dark = 0;
  for (let y = Math.round(box.top); y < Math.round(box.bottom); y += 2) {
    for (let x = Math.round(box.left); x < Math.round(box.right); x += 2) {
      if (inside(x, y, inner) && isDeepDark(image, x, y, boost, innerMean)) dark++;
    }
  }
  return dark;
}

function isDeepDark(image: ImageData, x: number, y: number, boost: number, innerMean: number): boolean {
  const { s, v } = sample(image, x, y);
  const value = v * boost;
  return isDark(s, value) && value < innerMean * 0.6;
}

function sample(image: ImageData, x: number, y: number): { h: number; s: number; v: number } {
  const at = (y * image.width + x) * 4;
  return rgbToHsv(image.data[at], image.data[at + 1], image.data[at + 2]);
}

function isRawBlue(h: number, s: number, v: number): boolean {
  return h >= 170 && h < 285 && s >= 0.25 && v >= 0.12;
}

function isNeutral(s: number, v: number): boolean {
  return s < 0.2 && v < 0.8;
}

function classify(h: number, s: number, v: number): RobotColor | null {
  if (s <= 0.3) return null;
  // A navy piece on a bright board sits below the value floor the lit pieces need.
  if (v <= 0.2 && !(s > 0.5 && v > 0.08)) return null;
  if (h >= 335 || h < 24) return "red";
  if (h < 60) return "yellow";
  if (h < 170) return "green";
  if (h < 275) return "blue";
  return null;
}

function isDark(s: number, v: number): boolean {
  return v < 0.3 && s < 0.45;
}
