import { handle, type SolveRequest, type SolveResponse } from "ricochet-robots-solver/protocol";

/** The page's worker: the engine runs here, so a deep search never blocks the board or the cursor. */
self.onmessage = async (event: MessageEvent<SolveRequest>) => {
  (self as unknown as { postMessage: (message: SolveResponse) => void }).postMessage(await handle(event.data));
};
