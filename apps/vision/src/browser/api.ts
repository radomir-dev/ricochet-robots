import type { BoardTarget } from "../cv/shareLink";
import type { Board } from "../solver/boardState";
import type { Request } from "./worker";

type Ask = Omit<Extract<Request, { type: "scan" }>, "id"> | Omit<Extract<Request, { type: "solve" }>, "id">;

interface Response {
  type: "result";
  id: string;
  ok: boolean;
  result?: unknown;
  error?: string;
}

const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
const waiting = new Map<string, (response: Response) => void>();
let nextId = 0;

worker.onerror = (event) => {
  for (const resolve of waiting.values()) resolve({ type: "result", id: "", ok: false, error: `worker: ${event.message}` });
  waiting.clear();
};

worker.onmessage = (event: MessageEvent<Response>) => {
  const resolve = waiting.get(event.data.id);
  if (!resolve) return;
  waiting.delete(event.data.id);
  resolve(event.data);
};

function ask(request: Ask): Promise<Response> {
  const id = String(++nextId);
  return new Promise((resolve) => {
    waiting.set(id, resolve);
    worker.postMessage({ ...request, id });
  });
}

export async function scanPhoto(
  image: ImageData,
  corners: Array<{ x: number; y: number }> | null,
): Promise<unknown> {
  const response = await ask({
    type: "scan",
    image: { width: image.width, height: image.height, data: image.data },
    corners,
  });
  if (!response.ok) throw new Error(response.error ?? "scan failed");
  return response.result;
}

export interface SolveInput {
  board: { hWalls: ArrayLike<number>; vWalls: ArrayLike<number>; robots: Board["robots"] };
  quarters: Array<{ id: string; color: string }>;
  target: BoardTarget;
}

export async function solveBoard(input: SolveInput): Promise<unknown> {
  const response = await ask({ type: "solve", ...input });
  if (!response.ok) throw new Error(response.error ?? "solve failed");
  return response.result;
}
