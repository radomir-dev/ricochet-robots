import { describe, expect, it } from "vitest";
import { replay } from "../../core/index.js";
import { BeamSearchSolver } from "../solvers/beam";
import { GreedyBestFirstSolver } from "../solvers/greedy";
import { board } from "./helpers";

function sample() {
  return board({
    width: 6,
    height: 6,
    robots: { red: { x: 0, y: 0 }, blue: { x: 2, y: 2 } },
    target: { robot: "red", cell: { x: 5, y: 5 } },
  });
}

describe("GreedyBestFirstSolver", () => {
  it("finds a legal plan without claiming it is shortest", async () => {
    const puzzle = sample();
    const result = await new GreedyBestFirstSolver().solve(puzzle);

    expect(result.depth).toBeGreaterThan(0);
    expect(result.complete).toBe(false);
    expect(replay(puzzle, result.moves ?? []).verdict.legal).toBe(true);
  });

  it("returns no plan when the state limit is hit", async () => {
    const result = await new GreedyBestFirstSolver().solve(sample(), { maxStates: 1 });
    expect(result.depth).toBe(-1);
    expect(result.moves).toBeNull();
    expect(result.complete).toBe(false);
  });
});

describe("BeamSearchSolver", () => {
  it("finds a legal plan on a small board", async () => {
    const puzzle = sample();
    const result = await new BeamSearchSolver().solve(puzzle);

    expect(result.depth).toBeGreaterThan(0);
    expect(result.complete).toBe(false);
    expect(replay(puzzle, result.moves ?? []).verdict.legal).toBe(true);
  });

  it("reports an incomplete search as no plan instead of throwing", async () => {
    const result = await new BeamSearchSolver().solve(sample(), { maxStates: 1 });
    expect(result.depth).toBe(-1);
    expect(result.moves).toBeNull();
    expect(result.complete).toBe(false);
    expect(result.unsupported).toBeUndefined();
  });
});
