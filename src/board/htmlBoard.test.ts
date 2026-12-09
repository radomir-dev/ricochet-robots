import { describe, expect, it } from "vitest";
import { parsePuzzle } from "../core/index.js";
import { HtmlBoard } from "./htmlBoard.js";
import { boardOf } from "./puzzle.js";

/** jsdom has no ImageData, and the board only needs pixels to build a data url. */
function fakeImage(size: number): ImageData {
  return { width: size, height: size, data: new Uint8ClampedArray(size * size * 4), colorSpace: "srgb" } as ImageData;
}

function mount(size: number) {
  const host = document.createElement("div");
  const puzzle = parsePuzzle({
    id: `blank-${size}`,
    width: size,
    height: size,
    hWalls: Array.from({ length: size + 1 }, () => 0),
    vWalls: Array.from({ length: size + 1 }, () => 0),
    robots: { red: [0, 0] },
    target: { robot: "red", cell: [0, 0] },
  });
  const board = new HtmlBoard(host, () => undefined, undefined, undefined, size);
  board.setRobots(fakeImage(size), boardOf(puzzle));
  return { board, host };
}

describe("the hole in the middle", () => {
  it("is drawn on the 16 by 16 board", () => {
    const { host } = mount(16);
    expect(host.querySelector(".hb-centre-block")).not.toBeNull();
  });

  it("is not drawn on a smaller board, whose cells are all playable", () => {
    const { host } = mount(4);
    expect(host.querySelector(".hb-centre-block")).toBeNull();
  });
});

describe("robots parked off the board", () => {
  it("never puts two of them on one cell when the bottom row runs out", () => {
    const { host } = mount(4);
    const tokens = [...host.querySelectorAll<HTMLElement>(".hb-robot")];
    const spots = tokens.map((token) => `${token.style.left}|${token.style.top}`);
    expect(new Set(spots).size).toBe(spots.length);
  });
});

describe("robot tokens through a browser zoom", () => {
  it("takes its width from the field, so it stays in its cell when the board is scaled", () => {
    const { host } = mount(4);
    const tokens = [...host.querySelectorAll<HTMLElement>(".hb-robot, .hb-plack")];
    expect(tokens.length).toBeGreaterThan(0);
    for (const token of tokens) expect(token.style.width).toMatch(/^\d+(\.\d+)?%$/);
  });

  it("shrinks with the cell as the board gets more of them", () => {
    const width = (size: number) => {
      const token = mount(size).host.querySelector<HTMLElement>(".hb-robot");
      return Number.parseFloat(token?.style.width ?? "");
    };
    expect(width(16)).toBeLessThan(width(4));
  });
});
