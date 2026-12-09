import { describe, expect, it } from "vitest";
import { parsePuzzle, type Puzzle } from "../../core/index.js";
import { refusal, spareCell } from "./kevin";

const SIZE = 16;

/** A board whose centre 2 by 2 is a sealed box, the way the real board prints it. */
function boxedCentre(): { hWalls: number[]; vWalls: number[] } {
  const hWalls = Array.from({ length: SIZE + 1 }, () => 0);
  const vWalls = Array.from({ length: SIZE + 1 }, () => 0);
  for (const x of [7, 8]) {
    hWalls[7] |= 1 << x;
    hWalls[9] |= 1 << x;
    vWalls[7] |= 1 << x;
    vWalls[9] |= 1 << x;
  }
  hWalls[8] |= (1 << 7) | (1 << 8);
  vWalls[8] |= (1 << 7) | (1 << 8);
  return { hWalls, vWalls };
}

function board(overrides: Partial<Record<string, unknown>> = {}): Puzzle {
  return parsePuzzle({
    id: "test",
    width: 16,
    height: 16,
    ...boxedCentre(),
    robots: { red: [1, 1], green: [2, 2], yellow: [3, 3], blue: [4, 4] },
    mirrors: [],
    target: { robot: "red", cell: [10, 10] },
    ...overrides,
  });
}

describe("his five-robot engine on a four-robot board", () => {
  it("parks the spare in the sealed centre, where it can neither move nor be reached", () => {
    expect(spareCell(board())).toEqual({ x: 7, y: 7 });
  });

  it("refuses when the centre is open, since the spare would be a live obstacle", () => {
    const open = parsePuzzle({
      id: "open",
      width: 16,
      height: 16,
      hWalls: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      vWalls: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      robots: { red: [1, 1], green: [2, 2], yellow: [3, 3], blue: [4, 4] },
      mirrors: [],
      target: { robot: "red", cell: [10, 10] },
    });
    expect(spareCell(open)).toBeNull();
    expect(refusal(open)).not.toBeNull();
  });

  it("keeps a five-robot board, which needs no spare", () => {
    const five = board({ robots: { black: [5, 5], red: [1, 1], green: [2, 2], yellow: [3, 3], blue: [4, 4] } });
    expect(refusal(five)).toBeNull();
  });

  it("refuses two missing robots, which would need the same cell", () => {
    const two = board({ robots: { red: [1, 1], green: [2, 2], blue: [4, 4] } });
    expect(refusal(two)).not.toBeNull();
  });
});
