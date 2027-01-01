import { describe, expect, it } from "vitest";
import { scoreAnswer, type BoardAnswer } from "./modelScore";

const expected: BoardAnswer = {
  robots: { red: "B2", blue: "D4" },
  center: { colour: "yellow", shape: "triangle" },
  quarters: ["red", "yellow", "blue", "green"],
  targets: [{ colour: "red", shape: "circle", cell: "C3" }],
  vortex: "H8",
};

describe("scoreAnswer", () => {
  it("counts exact hits and one-cell misses", () => {
    const score = scoreAnswer(
      {
        robots: { red: "B3", blue: "D4" },
        center: { colour: "yellow", shape: "triangle" },
        quarters: ["red", "green", "blue", "green"],
        targets: [{ colour: "red", shape: "circle", cell: "G12" }],
        vortex: "H7",
      },
      expected,
    );
    expect(score.robots).toEqual({ hits: 1, near: 1, total: 2 });
    expect(score.center).toEqual({ hits: 1, near: 0, total: 1 });
    expect(score.quarters).toEqual({ hits: 3, near: 0, total: 4 });
    expect(score.targets).toEqual({ hits: 0, near: 0, total: 1 });
    expect(score.vortex).toEqual({ hits: 0, near: 1, total: 1 });
  });

  it("treats missing answers as misses", () => {
    const score = scoreAnswer({}, expected);
    expect(score.robots.hits).toBe(0);
    expect(score.vortex.near).toBe(0);
    expect(score.center.total).toBe(1);
  });
});
