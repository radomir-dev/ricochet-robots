import { readdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { asCapabilities } from "./manifest.js";
import { SubprocessSolver } from "./subprocess.js";
import type { Capabilities } from "./capabilities.js";
import type { Solver } from "./types.js";

/** The folder holding one directory per external engine, each with a manifest.json. */
export const ENGINES_DIR = fileURLToPath(new URL("../../engines", import.meta.url));

interface BaseEntry {
  name: string;
  version: string;
  capabilities: Capabilities;
  /** Who wrote the engine, when the manifest says. */
  author?: string;
  licence?: string;
  url?: string;
  abstract?: string;
  summary?: string;
  /** Absolute directory the adapter lives in. */
  dir: string;
  path: string;
}

/** A manifest either names a command to run out of process, or a module the caller loads itself. */
export type ManifestEntry =
  | (BaseEntry & { kind: "process"; command: string[] })
  | (BaseEntry & { kind: "module"; module: string });

/** Every engine folder under `dir` that carries a manifest, as a solver ready to run. */
export async function loadEngines(dir: string = ENGINES_DIR): Promise<Map<string, Solver>> {
  const solvers = new Map<string, Solver>();
  for (const entry of await readManifests(dir)) {
    if (entry.kind !== "process") continue;
    if (solvers.has(entry.name)) throw new Error(`${entry.path}: name "${entry.name}" is already taken`);
    solvers.set(
      entry.name,
      new SubprocessSolver({
        name: entry.name,
        version: entry.version,
        command: entry.command,
        capabilities: entry.capabilities,
        author: entry.author,
        licence: entry.licence,
        url: entry.url,
        abstract: entry.abstract,
        summary: entry.summary,
        dir: entry.dir,
      }),
    );
  }
  return solvers;
}

export async function readManifests(dir: string): Promise<ManifestEntry[]> {
  let entries: string[];
  try {
    entries = await readdir(dir);
  } catch {
    return [];
  }

  const manifests: ManifestEntry[] = [];
  for (const entry of entries.sort()) {
    const path = join(dir, entry, "manifest.json");
    let text: string;
    try {
      text = await readFile(path, "utf8");
    } catch {
      continue;
    }
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch (error) {
      throw new Error(`${path}: ${(error as Error).message}`, { cause: error });
    }
    manifests.push(asManifest(raw, resolve(dir, entry), path));
  }
  return manifests;
}

function asText(value: unknown, path: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || value.length === 0) throw new Error(`${path} must be a non-empty string`);
  return value;
}

function asManifest(raw: unknown, dir: string, path: string): ManifestEntry {
  if (raw === null || typeof raw !== "object") throw new Error(`${path}: expected an object`);
  const manifest = raw as Record<string, unknown>;
  const { name, version, command, module } = manifest;

  if (typeof name !== "string" || name.length === 0) throw new Error(`${path}: name must be a non-empty string`);
  if (version !== undefined && typeof version !== "string") throw new Error(`${path}: version must be a string`);
  const base = {
    name,
    version: (version as string | undefined) ?? "0.0.0",
    capabilities: asCapabilities(manifest.capabilities, `${path}: capabilities`),
    author: asText(manifest.author, `${path}: author`),
    licence: asText(manifest.licence, `${path}: licence`),
    url: asText(manifest.url, `${path}: url`),
    abstract: asText(manifest.abstract, `${path}: abstract`),
    summary: asText(manifest.summary, `${path}: summary`),
    dir,
    path,
  };

  if ((command === undefined) === (module === undefined)) {
    throw new Error(`${path}: needs exactly one of command (a subprocess) or module (an in-process solver)`);
  }
  if (module !== undefined) {
    if (typeof module !== "string" || module.length === 0) throw new Error(`${path}: module must be a non-empty path`);
    return { ...base, kind: "module", module };
  }
  if (!Array.isArray(command) || command.length === 0 || !command.every((part) => typeof part === "string")) {
    throw new Error(`${path}: command must be a non-empty array of strings`);
  }
  return { ...base, kind: "process", command };
}
