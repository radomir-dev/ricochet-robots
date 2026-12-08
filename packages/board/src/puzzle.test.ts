import { describe, expect, it } from "vitest";
import { parsePuzzle, slide } from "ricochet-robots-core";
import { boardOf, stepsOf } from "./puzzle.js";

function openBoard(robots: Record<string, [number, number]>, target: [number, number] = [3, 0]) {
  return parsePuzzle({
    id: "open",
    width: 4,
    height: 4,
    hWalls: [0, 0, 0, 0, 0],
    vWalls: [0, 0, 0, 0, 0],
    robots,
    target: { robot: "red", cell: target },
  });
}

describe("the board a puzzle draws", () => {
  it("places every robot of the puzzle and leaves the rest empty", () => {
    const puzzle = openBoard({ red: [0, 0], blue: [2, 2] });
    const board = boardOf(puzzle);

    expect(board.robots.red).toEqual({ x: 0, y: 0 });
    expect(board.robots.blue).toEqual({ x: 2, y: 2 });
    expect(board.robots.black).toBeUndefined();
    expect(board.hWalls).toBe(puzzle.hWalls);
  });
});

describe("the steps the player animates", () => {
  it("ends each move where the referee's own slide does", () => {
    const puzzle = openBoard({ red: [0, 0], blue: [2, 2], green: [1, 3] });
    const moves = [
      { robot: "red", dir: "E" },
      { robot: "blue", dir: "N" },
    ];
    const steps = stepsOf(puzzle, moves);

    expect(steps).toHaveLength(2);

    const afterFirst = slide(puzzle, puzzle.robots, "red", "E");
    expect(steps[0].path?.[0]).toEqual(puzzle.robots.red);
    expect(steps[0].path?.[steps[0].path.length - 1]).toEqual(afterFirst);
    expect((steps[0].robots as Record<string, { x: number; y: number }>).red).toEqual(afterFirst);

    const second = puzzle.robots.blue;
    const afterSecond = slide(puzzle, { ...puzzle.robots, red: afterFirst! }, "blue", "N")!;
    expect(steps[1].path?.[steps[1].path.length - 1]).toEqual(afterSecond);
    expect(steps[1].path?.[0]).toEqual(second);
    expect(steps[1].path?.[1]).toEqual({ x: second!.x, y: second!.y - 1 });
  });

  it("stops at the first move the rules cannot play instead of inventing one", () => {
    const puzzle = openBoard({ red: [0, 0] });
    const steps = stepsOf(puzzle, [
      { robot: "red", dir: "E" },
      { robot: "black", dir: "E" },
    ]);

    expect(steps).toHaveLength(1);
  });
});
