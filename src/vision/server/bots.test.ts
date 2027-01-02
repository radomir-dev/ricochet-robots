import { describe, expect, it } from "vitest";
import { listBots, solveWithBot } from "./bots";
import type { SolveRequest } from "./boardRequest";

const WALL_ALL = 0xffff;
const PLAIN_QUARTERS = ["red-1", "green-1", "yellow-1", "blue-1"];

function request(quarterIds: string[] = PLAIN_QUARTERS): SolveRequest {
  const hWalls = Array.from({ length: 17 }, () => 0);
  const vWalls = Array.from({ length: 17 }, () => 0);
  hWalls[0] = WALL_ALL;
  hWalls[16] = WALL_ALL;
  vWalls[0] = WALL_ALL;
  vWalls[16] = WALL_ALL;
  vWalls[2] = 1; // stop the red robot at (1, 0), on its target
  return {
    board: {
      hWalls,
      vWalls,
      robots: { red: { x: 0, y: 0 }, yellow: null, green: null, blue: null, black: null },
    },
    quarters: quarterIds.map((id) => ({ id, color: id.split("-")[0] })),
    target: { cell: { x: 1, y: 0 }, colour: "red", label: "red target" },
  };
}

describe("review bots", () => {
  it("turns a board result into the player's move steps", async () => {
    const result = await solveWithBot(request(), "naive-bfs");
    expect(result.error).toBeUndefined();
    expect(result.solution?.moves).toBe(1);
    expect(result.solution?.steps[0]).toMatchObject({
      robot: 1,
      direction: "E",
      path: [
        { x: 0, y: 0 },
        { x: 1, y: 0 },
      ],
    });
    expect(result.solution?.steps[0]?.robots.red).toEqual({ x: 1, y: 0 });
  });

  it("excludes solvers that cannot handle mirrors based on the quarters", async () => {
    const bots = await listBots(request(["red-0", "green-1", "yellow-1", "blue-1"]));
    const byId = new Map(bots.bots.map((bot) => [bot.id, bot]));
    expect(byId.get("naive-bfs")?.compatible).toBe(true);
    expect(byId.get("johnnoel")?.compatible).toBe(false);
    expect(byId.get("johnnoel")?.reason).toContain("mirrors");
  });
});
