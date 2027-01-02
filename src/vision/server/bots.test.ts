import { describe, expect, it } from "vitest";
import { FEATURED_BOTS } from "../featuredBots";
import { listBots, solveWithBot } from "./bots";
import type { SolveRequest } from "./boardRequest";

const WALL_ALL = 0xffff;
const PLAIN_QUARTERS = ["red-1", "green-1", "yellow-1", "blue-1"];

function request(quarterIds: string[] = PLAIN_QUARTERS, fiveRobots = false): SolveRequest {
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
      robots: {
        red: { x: 0, y: 0 },
        yellow: fiveRobots ? { x: 15, y: 15 } : null,
        green: fiveRobots ? { x: 14, y: 14 } : null,
        blue: fiveRobots ? { x: 13, y: 13 } : null,
        black: fiveRobots ? { x: 5, y: 5 } : null,
      },
    },
    quarters: quarterIds.map((id) => ({ id, color: id.split("-")[0] })),
    target: { cell: { x: 1, y: 0 }, colour: "red", label: "red target" },
  };
}

describe("review bots", () => {
  it("lists only the curated bots with distinct algorithmic ideas", async () => {
    const { bots } = await listBots(request());
    expect(bots.map((bot) => bot.id).sort()).toEqual([...FEATURED_BOTS].sort());
  });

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
    expect(typeof result.timeMs).toBe("number");
  });

  it("excludes solvers that cannot handle mirrors based on the quarters", async () => {
    const bots = await listBots(request(["red-0", "green-1", "yellow-1", "blue-1"]));
    const byId = new Map(bots.bots.map((bot) => [bot.id, bot]));
    expect(byId.get("naive-bfs")?.compatible).toBe(true);
    expect(byId.get("driftingdroids")?.compatible).toBe(false);
    expect(byId.get("driftingdroids")?.reason).toContain("mirrors");
  });

  it("lets four-robot solvers handle five robots by fencing the black one in", async () => {
    const five = request(PLAIN_QUARTERS, true);
    const bots = await listBots(five);
    const byId = new Map(bots.bots.map((bot) => [bot.id, bot]));
    expect(byId.get("greedy-best-first")).toMatchObject({ compatible: true, adapted: false });
    expect(byId.get("beam-search")).toMatchObject({ compatible: true, adapted: false });

    const result = await solveWithBot(five, "fogleman");
    expect(result.adapted).toBe(true);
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
    expect(result.solution?.steps[0]?.robots.black).toEqual({ x: 5, y: 5 });
    expect(result.timeMs).toBeLessThanOrEqual(result.wallMs ?? Number.POSITIVE_INFINITY);
  });

  it("runs a named-target solver once per colour for a vortex target and keeps the shortest", async () => {
    const vortex = {
      ...request(PLAIN_QUARTERS, true),
      target: { cell: { x: 1, y: 0 }, colour: "any", label: "vortex" },
    } as SolveRequest;
    const bots = await listBots(vortex);
    expect(bots.bots.find((bot) => bot.id === "subgoal-decomposition")?.compatible).toBe(true);

    const result = await solveWithBot(vortex, "subgoal-decomposition");
    expect(result.error).toBeUndefined();
    expect(result.solution?.moves).toBe(1);
  });
});
