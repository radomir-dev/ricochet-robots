import { handle, type SolveRequest, type SolveResponse } from "ricochet-robots-solver/protocol";

self.onmessage = async (event: MessageEvent<SolveRequest>) => {
  (self as unknown as { postMessage: (message: SolveResponse) => void }).postMessage(await handle(event.data));
};
