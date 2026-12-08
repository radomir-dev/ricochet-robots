/**
 * Kevin Cox's engine on the command line: his published package imports its wasm through `fs`,
 * which is exactly what Node can do, so the board goes straight in.
 */
import { Game, execute } from "ricochetrobots";
import type { Puzzle } from "ricochet-robots-core";
import { refusal, run, type KevinAnswer, type KevinApi } from "../src/browser/kevinBoard";

const api = { Game, execute } as unknown as KevinApi;

export function solveWithKevin(puzzle: Puzzle): KevinAnswer | null {
  if (refusal(puzzle) !== null) return null;
  return run(api, puzzle);
}

export { refusal };
