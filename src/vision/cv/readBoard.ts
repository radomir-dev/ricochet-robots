import { parseBoardWithQuarters, type ParsedBoard } from "./boardParser";
import { warp, type Point } from "./homography";
import { rectify } from "./rectify";

const WORK_SIZE = 800;

export interface BoardReading {
  quad: Point[];
  even: ImageData;
  parsed: ParsedBoard;
}

/** Straighten the photo along each candidate quad and keep the reading the quarters fit best. */
export function readBoard(source: ImageData, quads: Point[][]): BoardReading {
  const readings = quads.map((quad) => {
    const warped = warp(source, quad, WORK_SIZE);
    const even = rectify(warped, parseBoardWithQuarters(warped).grid);
    return { quad, even, parsed: parseBoardWithQuarters(even) };
  });
  return readings.reduce((best, next) => (next.parsed.score > best.parsed.score ? next : best));
}
