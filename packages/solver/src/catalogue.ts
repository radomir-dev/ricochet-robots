import type { Puzzle } from "ricochet-robots-core";
import type { Solver, SolverCredit } from "./solver.js";

export interface CatalogueEntry {
  name: string;
  credit: SolverCredit;
  /** Whether the engine can represent this board, decided without loading it. */
  accepts(puzzle: Puzzle): boolean;
  load(): Promise<Solver>;
}

const SIZE = 16;

/**
 * Every engine this package can run, best first. Entries are loaded on demand, so a bundle
 * pays for the engine that answers and nothing else.
 */
export const CATALOGUE: readonly CatalogueEntry[] = [
  {
    name: "kevincox",
    credit: {
      name: "kevincox",
      version: "0.1.0",
      author: "Kevin Cox",
      licence: "Apache-2.0",
      url: "https://gitlab.com/kevincox/ricochetrobots",
      ported: true,
    },
    accepts: (puzzle) => {
      const robots = Object.keys(puzzle.robots).length;
      if (puzzle.width > SIZE || puzzle.height > SIZE || robots > 5) return false;
      return robots === 5 || puzzle.width < SIZE || puzzle.height < SIZE;
    },
    load: async () => (await import("./solvers/kevincox/index.js")).kevincox,
  },
  {
    name: "astar-slides",
    credit: {
      name: "astar-slides",
      version: "0.1.0",
      author: "Radomir",
      licence: "MIT",
      url: "https://github.com/ricochet-robots-fans/ricochet-robots-solver",
      ported: false,
    },
    accepts: () => true,
    load: async () => (await import("./solvers/astar.js")).astar,
  },
  {
    name: "naive-bfs",
    credit: {
      name: "naive-bfs",
      version: "0.1.0",
      author: "Radomir",
      licence: "MIT",
      url: "https://github.com/ricochet-robots-fans/ricochet-robots-solver",
      ported: false,
    },
    accepts: () => true,
    load: async () => (await import("./solvers/naive.js")).naive,
  },
];

export function entryNamed(name: string): CatalogueEntry {
  const entry = CATALOGUE.find((candidate) => candidate.name === name);
  if (!entry) throw new Error(`unknown solver "${name}"; available: ${CATALOGUE.map((one) => one.name).join(", ")}`);
  return entry;
}

/** The credits a caller can show without loading anything. */
export function credits(): SolverCredit[] {
  return CATALOGUE.map((entry) => entry.credit);
}
