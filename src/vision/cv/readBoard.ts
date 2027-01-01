import { parseBoardWithQuarters, type ParsedBoard } from "./boardParser";
import { warp, type Point } from "./homography";
import { rectify } from "./rectify";

const WORK_SIZE = 800;

export interface BoardReading {
  quad: Point[];
  even: ImageData;
  parsed: ParsedBoard;
  photoGrid: { xs: number[]; ys: number[] };
}

/** Straighten the photo along each candidate quad and keep the reading the quarters fit best. */
export function readBoard(source: ImageData, quads: Point[][]): BoardReading {
  const readings = quads.map((quad) => {
    const warped = warp(source, quad, WORK_SIZE);
    const raw = parseBoardWithQuarters(warped);
    const even = rectify(warped, raw.grid);
    return {
      quad,
      even,
      parsed: parseBoardWithQuarters(even),
      photoGrid: { xs: raw.grid.xs.map((x) => x / WORK_SIZE), ys: raw.grid.ys.map((y) => y / WORK_SIZE) },
    };
  });
  return readings.reduce((best, next) => (next.parsed.score > best.parsed.score ? next : best));
}
