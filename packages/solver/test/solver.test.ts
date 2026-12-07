import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parsePuzzle } from "ricochet-robots-core";
import { replay } from "ricochet-robots-core";
import { solve, solveWith } from "../src/index.js";
import { handle, type SolveRequest } from "../src/protocol.js";

function fixture(name: string): unknown {
  return JSON.parse(readFileSync(join(import.meta.dirname, "fixtures", `${name}.json`), "utf8"));
}

describe("puzzle format", () => {
  it("rejects a robot standing on a mirror", () => {
    const raw = fixture("mirror-bounce") as Record<string, unknown>;
    const broken = { ...raw, robots: { red: [1, 0] } };
    expect(() => parsePuzzle(broken)).toThrow(/starts on a mirror/);
  });

  it("fills in the outer walls so a half-written board is still sealed", () => {
    const raw = fixture("mirror-bounce") as Record<string, unknown>;
    const board = parsePuzzle({ ...raw, hWalls: [0, 0, 0, 0, 0], vWalls: [0, 0, 0, 0, 0] });
    expect(board.hWalls[0] & 0b1111).toBe(0b1111);
    expect(board.vWalls[4] & 0b1111).toBe(0b1111);
  });
});

describe("referee", () => {
  it("rejects a slide that could have gone further", async () => {
    const board = parsePuzzle(fixture("two-moves"));
    const short = [{ robot: "red" as const, dir: "E" as const }];
    expect(replay(board, short).verdict.legal).toBe(false);
  });

  it("accepts a solution the engine produced", async () => {
    const board = parsePuzzle(fixture("two-moves"));
    const answer = await solve(board);
    expect(answer.moves).not.toBeNull();
    expect(replay(board, answer.moves ?? []).verdict.legal).toBe(true);
  }, 60_000);
});

describe("portfolio", () => {
  it("names the engine that answered", async () => {
    const answer = await solve(fixture("mirror-bounce"));
    expect(answer.solver.name).toBe("astar-slides");
    expect(answer.solver.licence).toBe("MIT");
    expect(answer.depth).toBe(1);
    expect(answer.verdict.legal).toBe(true);
  }, 60_000);

  it("can be told which engine to use", async () => {
    const answer = await solveWith("naive-bfs", fixture("mirror-bounce"));
    expect(answer.solver.name).toBe("naive-bfs");
    expect(answer.depth).toBe(1);
    expect(answer.verdict.legal).toBe(true);
  }, 60_000);

  it("covers a four-robot board with mirrors, which the wasm engine cannot represent", async () => {
    const board = fixture("mirror-pair-north-1-1-r4") as { expected: number };
    const answer = await solve(board);

    expect(answer.solver.name).toBe("astar-slides");
    expect(answer.depth).toBe(board.expected);
    expect(answer.complete).toBe(true);
    expect(answer.verdict.legal).toBe(true);
    expect(answer.states ?? Infinity).toBeLessThan(10_000);
  }, 60_000);

  it("agrees with the exhaustive engine on a mirror-free board", async () => {
    const byPortfolio = await solve(fixture("two-moves"));
    const byNaive = await solveWith("naive-bfs", fixture("two-moves"));
    expect(byPortfolio.depth).toBe(byNaive.depth);
    expect(byPortfolio.verdict.legal && byNaive.verdict.legal).toBe(true);
  }, 60_000);
});

describe("protocol", () => {
  it("answers a solve request with the same envelope a worker posts", async () => {
    const request: SolveRequest = { type: "solve", id: "r1", puzzle: fixture("two-moves") };
    const response = await handle(request);
    expect(response.ok).toBe(true);
    if (!response.ok) return;
    expect(response.id).toBe("r1");
    expect(response.answer.solver.name).toBe("astar-slides");
  }, 60_000);

  it("reports a bad request instead of throwing through the worker", async () => {
    const response = await handle({ type: "solve", puzzle: { width: 0 } });
    expect(response.ok).toBe(false);
  });
});
