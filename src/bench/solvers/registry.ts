import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { JohnnoelSolver } from "./johnnoel/solver";
import { AspSolver } from "./asp/solver";
import { NaiveBfsSolver } from "./naive";
import { GreedyBestFirstSolver } from "./greedy";
import { BeamSearchSolver } from "./beam";
import { PddlLamaSolver, PddlSolver } from "./pddl/solver";
import { srdSolvers } from "./srd";
import { SubgoalSolver } from "./subgoals";
import { SubprocessSolver, readManifests, type ManifestEntry, type Solver } from "../../adapters/index.js";

export interface SolverInfo {
  solver: Solver;
  origin: "builtin" | "adapter";
}

interface SolverDescription {
  abstract: string;
  summary: string;
}

const MANIFESTS_DIR = fileURLToPath(new URL("./manifests", import.meta.url));

/**
 * Every solver the harness can run: the in-process built-ins plus every adapter folder under
 * `adaptersDir` that carries a manifest.json. An adapter is either a command to run as a
 * subprocess or a module whose default export is `solve`.
 */
export async function loadSolvers(adaptersDir: string): Promise<Map<string, SolverInfo>> {
  const solvers = new Map<string, SolverInfo>();
  const descriptions = await readDescriptions();
  const addBuiltin = (solver: Solver) => {
    const description = descriptions.get(solver.name);
    if (!description) throw new Error(`no manifest for built-in solver "${solver.name}"`);
    solvers.set(solver.name, { solver: Object.assign(solver, description), origin: "builtin" });
  };

  addBuiltin(new NaiveBfsSolver());
  addBuiltin(new GreedyBestFirstSolver());
  addBuiltin(new BeamSearchSolver());
  addBuiltin(new JohnnoelSolver());
  addBuiltin(new SubgoalSolver());
  for (const solver of srdSolvers()) addBuiltin(solver);
  addBuiltin(new AspSolver());
  addBuiltin(new PddlSolver());
  addBuiltin(new PddlLamaSolver());

  for (const entry of await readManifests(adaptersDir)) {
    const solver = entry.kind === "process" ? new SubprocessSolver(entry) : await loadModuleSolver(entry);
    if (solvers.has(solver.name))
      throw new Error(`adapter ${entry.path}: solver name "${solver.name}" is already taken`);
    solvers.set(solver.name, { solver, origin: "adapter" });
  }

  return solvers;
}

async function readDescriptions(): Promise<Map<string, SolverDescription>> {
  const files = (await readdir(MANIFESTS_DIR)).filter((file) => file.endsWith(".json")).toSorted();
  const entries = await Promise.all(files.map((file) => readDescription(join(MANIFESTS_DIR, file))));
  const descriptions = new Map<string, SolverDescription>();
  for (const { name, abstract, summary } of entries) {
    if (descriptions.has(name)) throw new Error(`manifests: solver "${name}" is described twice`);
    descriptions.set(name, { abstract, summary });
  }
  return descriptions;
}

async function readDescription(path: string): Promise<SolverDescription & { name: string }> {
  const raw = JSON.parse(await readFile(path, "utf8")) as unknown;
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) throw new Error(`${path}: expected an object`);
  const value = raw as Record<string, unknown>;
  return {
    name: asText(value.name, `${path}: name`),
    abstract: asText(value.abstract, `${path}: abstract`),
    summary: asText(value.summary, `${path}: summary`),
  };
}

function asText(value: unknown, path: string): string {
  if (typeof value !== "string" || value.length === 0) throw new Error(`${path} must be a non-empty string`);
  return value;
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
    abstract: entry.abstract,
    summary: entry.summary,
    solve: imported.default as Solver["solve"],
  };
}
