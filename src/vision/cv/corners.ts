import { locateBoardRegion, regionMedian, type BoardRegion } from "./boardRegion";
import type { Point } from "./homography";
import { fitLineRansac, intersectLines, polygonArea, type Line } from "./lineFit";

const MAX_SIDE = 320;
const MIN_QUAD_SHARE = 0.2;

type Side = "top" | "bottom" | "left" | "right";

// How dark, and for how many pixels, the frame must look just inside a candidate edge for that
// edge to be taken as the table's rim rather than the board's.
interface Strictness {
  fraction: number;
  count: number;
}

interface Band extends Strictness {
  reach: number;
}

const STRICT: Strictness = { fraction: 0.65, count: 2 };
const LOOSE: Strictness = { fraction: 0.75, count: 1 };

export function detectBoardCorners(image: ImageData): Point[] | null {
  return detectBoardCornerCandidates(image)[0] ?? null;
}

/** The likeliest quad first; a second reading follows where a table rim could pass for the frame. */
export function detectBoardCornerCandidates(image: ImageData): Point[][] {
  const quads = [STRICT, LOOSE]
    .map((strictness) => detectWith(image, strictness))
    .filter((quad): quad is Point[] => quad !== null);
  const [first, second] = quads;
  return second && !sameQuad(first, second, image.width * 0.01) ? quads : quads.slice(0, 1);
}

function sameQuad(a: Point[], b: Point[], tolerance: number): boolean {
  return a.every((point, i) => Math.abs(point.x - b[i].x) <= tolerance && Math.abs(point.y - b[i].y) <= tolerance);
}

function detectWith(image: ImageData, strictness: Strictness): Point[] | null {
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height));
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  if (width < 24 || height < 24) return null;

  const gray = downsampleGray(image, width, height);
  const region = locateBoardRegion(gray, width, height);
  if (!region) return null;

  const corners = refineQuad(gray, region, width, height, strictness);
  if (!corners) return null;

  const scaled = corners.map(({ x, y }) => ({
    x: clamp(x / scale, 0, image.width),
    y: clamp(y / scale, 0, image.height),
  }));
  return polygonArea(scaled) >= image.width * image.height * MIN_QUAD_SHARE ? scaled : null;
}

function downsampleGray(image: ImageData, width: number, height: number): Float32Array {
  const out = new Float32Array(width * height);
  const sx = image.width / width;
  const sy = image.height / height;
  for (let y = 0; y < height; y++) {
    const srcRow = Math.min(image.height - 1, Math.floor((y + 0.5) * sy)) * image.width;
    for (let x = 0; x < width; x++) {
      const at = (srcRow + Math.min(image.width - 1, Math.floor((x + 0.5) * sx))) * 4;
      out[y * width + x] = 0.299 * image.data[at] + 0.587 * image.data[at + 1] + 0.114 * image.data[at + 2];
    }
  }
  return out;
}

function refineQuad(
  gray: Float32Array,
  box: BoardRegion,
  width: number,
  height: number,
  strictness: Strictness,
): Point[] | null {
  const bw = box.x1 - box.x0;
  const bh = box.y1 - box.y0;
  const margin = Math.round(box.tight ? Math.max(5, 0.05 * Math.min(bw, bh)) : Math.max(12, 0.12 * Math.min(bw, bh)));
  const band: Band = { ...strictness, reach: Math.max(8, Math.round(0.06 * Math.min(bw, bh))) };
  const interior = regionMedian(
    gray,
    width,
    Math.round(box.x0 + 0.15 * bw),
    Math.round(box.x1 - 0.15 * bw),
    Math.round(box.y0 + 0.15 * bh),
    Math.round(box.y1 - 0.15 * bh),
  );

  const fitted = {
    top: fitSide(gray, box, width, height, "top", margin, interior, band),
    bottom: fitSide(gray, box, width, height, "bottom", margin, interior, band),
    left: fitSide(gray, box, width, height, "left", margin, interior, band),
    right: fitSide(gray, box, width, height, "right", margin, interior, band),
  };
  const foundCount = Object.values(fitted).filter(Boolean).length;
  if (foundCount < 2) return null;

  const top = fitted.top ?? (box.y0 < 8 ? { m: 0, c: 0 } : null);
  const bottom = fitted.bottom ?? (box.y1 > height - 9 ? { m: 0, c: height - 1 } : null);
  const left = fitted.left ?? (box.x0 < 8 ? { m: 0, c: 0 } : null);
  const right = fitted.right ?? (box.x1 > width - 9 ? { m: 0, c: width - 1 } : null);
  if (!top || !bottom || !left || !right) return null;

  const corners = [
    intersectLines(top, left),
    intersectLines(top, right),
    intersectLines(bottom, right),
    intersectLines(bottom, left),
  ];
  return corners.every((p): p is Point => p !== null) ? corners : null;
}

function fitSide(
  gray: Float32Array,
  box: BoardRegion,
  width: number,
  height: number,
  side: Side,
  margin: number,
  interior: number,
  band: Band,
): Line | null {
  const points: Point[] = [];
  for (let i = 0; i < 48; i++) {
    const hit = scanEdge(gray, box, width, height, side, 0.08 + (0.84 * i) / 47, margin, interior, band);
    if (hit) points.push(hit);
  }
  return fitLineRansac(points, side === "left" || side === "right");
}

interface Ray {
  gray: (pos: number) => number;
  inMask: (pos: number) => number;
  limit: number;
  step: number;
  interior: number;
  band: Band;
}

function scanEdge(
  gray: Float32Array,
  box: BoardRegion,
  width: number,
  height: number,
  side: Side,
  t: number,
  margin: number,
  interior: number,
  band: Band,
): Point | null {
  const horizontal = side === "top" || side === "bottom";
  const fixed = horizontal ? Math.round(box.x0 + t * (box.x1 - box.x0)) : Math.round(box.y0 + t * (box.y1 - box.y0));
  const limit = horizontal ? height : width;
  const est = maskEdge(box.mask, width, height, fixed, side);
  if (est < 0) return null;

  const at = (data: ArrayLike<number>, pos: number) =>
    horizontal ? data[pos * width + fixed] : data[fixed * width + pos];
  const ray: Ray = {
    gray: (pos) => at(gray, pos),
    inMask: (pos) => at(box.mask, pos),
    limit,
    step: side === "top" || side === "left" ? 1 : -1,
    interior,
    band,
  };
  const lo = Math.max(0, est - margin);
  const hi = Math.min(limit - 1, est + margin);
  for (let pos = ray.step > 0 ? lo : hi; ray.step > 0 ? pos <= hi : pos >= lo; pos += ray.step) {
    if (!isBoardEdge(ray, pos)) continue;
    return horizontal ? { x: fixed, y: pos } : { x: pos, y: fixed };
  }
  return null;
}

function isBoardEdge(ray: Ray, pos: number): boolean {
  const { step, limit, interior } = ray;
  const inEnd = pos + step * 7;
  if (pos + step * 2 < 0 || pos + step * 2 >= limit || inEnd < 0 || inEnd >= limit) return false;
  if (ray.gray(pos) >= interior * 0.65) return false;
  const probe = pos + step * 5;
  if (probe >= 0 && probe < limit && !ray.inMask(probe)) return false;
  let sum = 0;
  for (let k = 2; k <= 7; k++) sum += ray.gray(pos + step * k);
  return sum / 6 > interior * 0.8 && !darkBandAhead(ray, pos);
}

function darkBandAhead(ray: Ray, pos: number): boolean {
  let dark = 0;
  for (let k = 5; k <= ray.band.reach; k++) {
    const at = pos + ray.step * k;
    if (at < 0 || at >= ray.limit) break;
    if (ray.gray(at) < ray.interior * ray.band.fraction) dark++;
  }
  return dark >= ray.band.count;
}

function maskEdge(mask: Uint8Array, width: number, height: number, fixed: number, side: Side): number {
  const horizontal = side === "top" || side === "bottom";
  const limit = horizontal ? height : width;
  let first = -1;
  let last = -1;
  let count = 0;
  for (let i = 0; i < limit; i++) {
    if (!(horizontal ? mask[i * width + fixed] : mask[fixed * width + i])) continue;
    if (first < 0) first = i;
    last = i;
    count++;
  }
  return count < 10 ? -1 : side === "top" || side === "left" ? first : last;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
