import { describe, expect, it } from "vitest";
import { boardMirrors } from "../cv/index.js";
import { chooseWinner, TOURNAMENT_ROSTER } from "./tournament";
import { drawGame, type TournamentConfig } from "./tournamentBoard";

function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function config(overrides: Partial<TournamentConfig> = {}): TournamentConfig {
  return {
    games: 1,
    robots: 5,
    mirrors: false,
    vortex: true,
    timerSeconds: 10,
    bots: TOURNAMENT_ROSTER,
    ...overrides,
  };
}

describe("tournament board draw", () => {
  it("draws one quarter of each colour and shuffles the symbols", () => {
    const board = drawGame(config(), seeded(7));
    expect(new Set(board.quarters.map((quarter) => quarter.color)).size).toBe(4);
    expect(board.targets).toHaveLength(17);
    expect(board.targets.some((target) => target.label === "vortex")).toBe(true);
    expect(drawGame(config({ vortex: false }), seeded(7)).targets).toHaveLength(16);
  });

  it("keeps mirror variants out when mirrors are off and in when they are on", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const plain = drawGame(config({ mirrors: false }), seeded(seed));
      expect(boardMirrors(plain.quarters).size).toBe(0);
      const mirrored = drawGame(config({ mirrors: true }), seeded(seed));
      expect(boardMirrors(mirrored.quarters).size).toBeGreaterThan(0);
    }
  });

  it("places four or five robots on free cells away from mirrors, targets and the sealed centre", () => {
    for (const robots of [4, 5] as const) {
      const board = drawGame(config({ robots, mirrors: true }), seeded(11));
      const placed = Object.entries(board.robots).filter(([, cell]) => cell !== null);
      expect(placed).toHaveLength(robots);
      expect(new Set(placed.map(([, cell]) => `${cell!.x},${cell!.y}`)).size).toBe(robots);
      const forbidden = new Set(board.targets.map((target) => `${target.cell.x},${target.cell.y}`));
      for (const cell of boardMirrors(board.quarters).values()) forbidden.add(`${cell.cell.x},${cell.cell.y}`);
      for (const cell of [
        [7, 7],
        [8, 7],
        [7, 8],
        [8, 8],
      ])
        forbidden.add(`${cell[0]},${cell[1]}`);
      for (const [, cell] of placed) expect(forbidden.has(`${cell!.x},${cell!.y}`)).toBe(false);
    }
  });
});

describe("round winner", () => {
  it("prefers the shortest legal plan, then the fastest time", () => {
    const winner = chooseWinner([
      { solver: "slow-short", outcome: "ok", depth: 4, timeMs: 9 },
      { solver: "fast-short", outcome: "ok", depth: 4, timeMs: 2 },
      { solver: "fast-long", outcome: "ok", depth: 5, timeMs: 0.1 },
      { solver: "broken", outcome: "timeout" },
    ]);
    expect(winner?.solver).toBe("fast-short");
  });

  it("returns no winner when nobody found a legal plan", () => {
    expect(
      chooseWinner([
        { solver: "a", outcome: "timeout" },
        { solver: "b", outcome: "illegal" },
      ]),
    ).toBeNull();
  });
});
