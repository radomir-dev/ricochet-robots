export interface Solution {
  steps?: { robot: number; direction: "N" | "E" | "S" | "W" }[];
  visited_states?: number;
}

export function execute(message: unknown): { Solve: Solution };

export default function init(input: { module_or_path: Uint8Array }): Promise<unknown>;
