/**
 * Loads Kevin Cox's engine in the browser.
 *
 * His published package is a wasm build whose glue reads the module through `fs`, which no
 * browser has. Nothing else in it is Node-only, so the glue is evaluated here with three small
 * stand-ins for `fs`, `path` and `util`, and the wasm is fetched as an asset instead of read
 * from disk.
 */
import type { Puzzle } from "ricochet-robots-core";
import { refusal, run, type KevinApi, type KevinAnswer } from "./kevinBoard";

export { CREDIT, refusal, spareCell, type KevinAnswer } from "./kevinBoard";

let pending: Promise<KevinApi | null> | null = null;

async function api(): Promise<KevinApi | null> {
  pending ??= (async () => {
    try {
      const glue = (await import("ricochetrobots/ricochetrobots.js?raw")).default;
      const wasmUrl = (await import("ricochetrobots/ricochetrobots_bg.wasm?url")).default;
      const bytes = new Uint8Array(await (await fetch(wasmUrl)).arrayBuffer());
      const shim = (id: string): unknown => {
        if (id === "fs") return { readFileSync: () => bytes };
        if (id === "path") return { join: (...parts: string[]) => parts.join("/") };
        if (id === "util") return { TextDecoder, TextEncoder };
        throw new Error(`no stand-in for "${id}"`);
      };
      const module = { exports: {} as Record<string, unknown> };
      const evaluate = new Function("module", "exports", "require", "__dirname", "__filename", glue);
      evaluate(module, module.exports, shim, "/", "/ricochetrobots.js");
      return module.exports as unknown as KevinApi;
    } catch {
      return null;
    }
  })();
  return pending;
}

export async function solveWithKevin(puzzle: Puzzle): Promise<KevinAnswer | null> {
  if (refusal(puzzle) !== null) return null;
  const loaded = await api();
  if (!loaded) return null;
  return run(loaded, puzzle);
}
