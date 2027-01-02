import type { Robots } from "../../core/index.js";
import type { Cell } from "../solver/boardState";
import type { TournamentConfig } from "./tournamentBoard";

export type { TournamentConfig };

export type Outcome = "ok" | "timeout" | "error" | "unsupported" | "skipped" | "no-solution" | "illegal";

export interface RoundResult {
  solver: string;
  outcome: Outcome;
  depth?: number;
  timeMs?: number;
  adapted?: boolean;
  note?: string;
}

export interface InternalResult extends RoundResult {
  end?: Robots;
}

export interface RoundSummary {
  game: number;
  round: number;
  rounds: number;
  target: { label: string; colour: string; cell: Cell };
  winner: string | null;
  depth: number | null;
  timeMs: number | null;
  results: RoundResult[];
}

export interface Standing {
  id: string;
  name: string;
  points: number;
  totalMoves: number;
  totalTimeMs: number;
}

export interface GameSummary {
  index: number;
  quarters: string[];
  winner: string | null;
  points: Record<string, number>;
}

export interface Snapshot {
  status: "idle" | "running" | "finished" | "cancelled" | "error";
  config: TournamentConfig | null;
  startedAt?: string;
  finishedAt?: string;
  stopping: boolean;
  completedRounds: number;
  viewingRound: number | null;
  error?: string;
  progress: { game: number; games: number; round: number; rounds: number; target: string };
  roundsPerGame: number;
  participants: Array<{ id: string; name: string; adapted: boolean }>;
  excluded: Array<{ id: string; reason: string }>;
  roster: Array<{ id: string; name: string }>;
  standings: Standing[];
  lastRound: RoundSummary | null;
  games: GameSummary[];
}
