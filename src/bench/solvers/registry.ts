import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { JohnnoelSolver } from "./johnnoel/solver";
import { AspSolver } from "./asp/solver";
import { NaiveBfsSolver } from "./naive";
import { PddlSolver } from "./pddl/solver";
import { srdSolvers } from "./srd";
import { SubgoalSolver } from "./subgoals";
import { SubprocessSolver, readManifests, type ManifestEntry, type Solver } from "../../adapters/index.js";

export interface SolverInfo {
  solver: Solver;
  origin: "builtin" | "adapter";
}

/**
 * Every solver the harness can run: the in-process built-ins plus every adapter folder under
 * `adaptersDir` that carries a manifest.json. An adapter is either a command to run as a
 * subprocess or a module whose default export is `solve`.
 */
export async function loadSolvers(adaptersDir: string): Promise<Map<string, SolverInfo>> {
  const solvers = new Map<string, SolverInfo>();
  const naive = new NaiveBfsSolver();
  solvers.set(naive.name, { solver: naive, origin: "builtin" });

  const johnnoel = new JohnnoelSolver();
  solvers.set(johnnoel.name, { solver: johnnoel, origin: "builtin" });

  const subgoals = new SubgoalSolver();
  solvers.set(subgoals.name, { solver: subgoals, origin: "builtin" });

  for (const solver of srdSolvers()) solvers.set(solver.name, { solver, origin: "builtin" });

  const asp = new AspSolver();
  solvers.set(asp.name, { solver: asp, origin: "builtin" });

  const pddl = new PddlSolver();
  solvers.set(pddl.name, { solver: pddl, origin: "builtin" });

  for (const entry of await readManifests(adaptersDir)) {
    const solver = entry.kind === "process" ? new SubprocessSolver(entry) : await loadModuleSolver(entry);
    if (solvers.has(solver.name))
      throw new Error(`adapter ${entry.path}: solver name "${solver.name}" is already taken`);
    solvers.set(solver.name, { solver, origin: "adapter" });
  }

  return solvers;
}

async function loadModuleSolver(entry: ManifestEntry & { kind: "module" }): Promise<Solver> {
  const file = resolve(entry.dir, entry.module);
  let imported: { default?: unknown };
  try {
    imported = await import(pathToFileURL(file).href);
  } catch (error) {
    throw new Error(`${entry.path}: cannot load ${entry.module}: ${(error as Error).message}`, { cause: error });
  }
  if (typeof imported.default !== "function") {
    throw new Error(`${entry.path}: ${entry.module} must default-export the solve function`);
  }
  return {
    name: entry.name,
    version: entry.version,
    capabilities: entry.capabilities,
    solve: imported.default as Solver["solve"],
  };
}
