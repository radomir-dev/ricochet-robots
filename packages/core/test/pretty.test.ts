import { describe, expect, it } from "vitest";
import { prettify, replay, tidiness } from "../src/index.js";
import { board } from "./helpers.js";

describe("prettify", () => {
  it("joins two runs of the same robot into one", () => {
    const puzzle = board({
      width: 5,
      height: 5,
      robots: { red: { x: 1, y: 1 }, blue: { x: 3, y: 3 } },
      target: { robot: "red", cell: { x: 1, y: 4 } },
    });

    const engine = [
      { robot: "red" as const, dir: "N" as const },
      { robot: "blue" as const, dir: "N" as const },
      { robot: "red" as const, dir: "S" as const },
    ];

    const tidy = prettify(puzzle, engine);
    expect(tidy.before.switches).toBe(2);
    expect(tidy.after).toEqual({ robots: 2, switches: 1 });
    expect(tidy.moves).toHaveLength(engine.length);
    expect(replay(puzzle, tidy.moves).verdict.legal).toBe(true);
  });

  it("keeps the engine's order when the tidy one would not move", () => {
    const puzzle = board({
      width: 5,
      height: 5,
      robots: { red: { x: 1, y: 2 }, blue: { x: 2, y: 2 } },
      target: { robot: "red", cell: { x: 4, y: 2 } },
    });

    // Red must step aside first; with it still in place blue has nowhere to go west.
    const engine = [
      { robot: "red" as const, dir: "E" as const },
      { robot: "blue" as const, dir: "W" as const },
    ];

    expect(replay(puzzle, [engine[1]!, engine[0]!]).verdict.legal).toBe(false);
    const tidy = prettify(puzzle, engine);
    expect(tidy.changed).toBe(false);
    expect(tidy.moves).toEqual(engine);
  });

  it("never trades a move for a tidier path", () => {
    const puzzle = board({
      width: 5,
      height: 5,
      robots: { red: { x: 1, y: 1 }, blue: { x: 3, y: 3 } },
      target: { robot: "red", cell: { x: 1, y: 4 } },
    });

    const engine = [
      { robot: "red" as const, dir: "N" as const },
      { robot: "blue" as const, dir: "N" as const },
      { robot: "red" as const, dir: "S" as const },
    ];

    const tidy = prettify(puzzle, engine);
    expect(tidy.moves).toHaveLength(engine.length);
  });

  it("leaves an already tidy path alone", () => {
    const puzzle = board({
      width: 5,
      height: 5,
      robots: { red: { x: 1, y: 1 } },
      target: { robot: "red", cell: { x: 1, y: 0 } },
    });

    const engine = [{ robot: "red" as const, dir: "N" as const }];
    const tidy = prettify(puzzle, engine);
    expect(tidy.changed).toBe(false);
    expect(tidiness(tidy.moves)).toEqual({ robots: 1, switches: 0 });
  });
});
