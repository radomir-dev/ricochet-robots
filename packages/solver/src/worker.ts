import { handle, type SolveRequest, type SolveResponse } from "./protocol.js";

/**
 * Worker entry. Solvers are imported lazily inside the worker, so the main thread only pays for
 * the engine that actually answers and nothing blocks while it runs.
 */
self.onmessage = async (event: MessageEvent<SolveRequest>) => {
  (self as unknown as { postMessage: (message: SolveResponse) => void }).postMessage(await handle(event.data));
};
