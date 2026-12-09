import { describe, expect, it } from "vitest";
import { QUARTERS, applyQuarter, type QuadrantSlot } from "../cv/quarters";
import { boardTargets } from "../cv/shareLink";
import { decodeBoard, encodeBoard, scanOf, type BoardState } from "./boardLink";

const quarters = [0, 5, 10, 15].map((index) => QUARTERS[index]!);

function stockState(): BoardState {
  const placed = quarters.map((quarter) => ({ id: quarter.id, color: quarter.color }));
  return {
    hWalls: [],
    vWalls: [],
    robots: {
      black: { x: 3, y: 4 },
      red: { x: 12, y: 9 },
      green: { x: 1, y: 14 },
      yellow: { x: 8, y: 2 },
      blue: { x: 15, y: 0 },
    },
    quarters: placed,
    centerSymbol: null,
    chosen: 3,
  };
}

describe("board links", () => {
  it("round-trips a stock board", () => {
    const state = stockState();
    const decoded = decodeBoard(encodeBoard(state));
    expect(decoded).not.toBeNull();
    expect(decoded!.quarters.map((quarter) => quarter.id)).toEqual(state.quarters.map((quarter) => quarter.id));
    expect(decoded!.robots).toEqual(state.robots);
    expect(boardTargets(scanOf(decoded!).quarters)[decoded!.chosen]).toEqual(boardTargets(quarters)[state.chosen]);
  });

  it("rebuilds every wall from the four tiles", () => {
    const expected = { hWalls: new Uint16Array(17), vWalls: new Uint16Array(17), robots: {} };
    quarters.forEach((quarter, slot) => applyQuarter(expected as never, quarter, slot as QuadrantSlot));

    const decoded = decodeBoard(encodeBoard(stockState()))!;
    expect(decoded.hWalls).toEqual(Array.from(expected.hWalls));
    expect(decoded.vWalls).toEqual(Array.from(expected.vWalls));
  });

  it("keeps a robot that is not on the board absent", () => {
    const state = stockState();
    state.robots = { ...state.robots, black: null };
    const decoded = decodeBoard(encodeBoard(state))!;
    expect(decoded.robots.black).toBeNull();
  });

  it("fits a board in a handful of characters", () => {
    expect(encodeBoard(stockState()).length).toBeLessThanOrEqual(16);
  });

  it("still reads a version 1 link", () => {
    const legacy =
      "AQAAEAACQgAAQAAAhAEQiAGAAYABUEEBgIAgAgQAAAgAAAAAAAAABSBAAAJCAIAABIgBgBGCBQAgEQBAgAAIAAAEAgAA7Er8lNoHDgMKAQF4AQ";
    const decoded = decodeBoard(legacy);
    expect(decoded).not.toBeNull();
    expect(Object.values(decoded!.robots).filter(Boolean)).toHaveLength(5);
    expect(decoded!.quarters).toHaveLength(4);
  });

  it("refuses a string that is not a board", () => {
    expect(decodeBoard("not-a-board")).toBeNull();
  });
});
