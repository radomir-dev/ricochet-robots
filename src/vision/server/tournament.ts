import type { GameBoard } from "./tournamentBoard";
import { drawGame, type TournamentConfig } from "./tournamentBoard";
import { mergeRobots, playRound, warmUp, yieldToEventLoop } from "./tournamentRun";
import type { RoundSummary, Snapshot, Standing } from "./tournamentTypes";
import { listBots } from "./bots";
import type { SolveRequest } from "./boardRequest";
import { FEATURED_BOTS } from "../featuredBots";

export { chooseWinner } from "./tournamentRun";
export type { GameSummary, Snapshot, Standing } from "./tournamentTypes";

export const TOURNAMENT_ROSTER: string[] = FEATURED_BOTS.filter((id) => id !== "clingo-asp" && id !== "pddl-fd");

interface HistoryEntry {
  progress: Snapshot["progress"];
  standings: Standing[];
  lastRound: RoundSummary | null;
}

interface TournamentState extends Omit<Snapshot, "status" | "completedRounds" | "viewingRound"> {
  status: "running" | "finished" | "cancelled" | "error";
  history: HistoryEntry[];
}

const ROSTER_NAMES: Record<string, string> = { kevincox: "Kevin Cox" };
let current: TournamentState | null = null;

function rosterList(): Snapshot["roster"] {
  return TOURNAMENT_ROSTER.map((id) => ({ id, name: ROSTER_NAMES[id] ?? id }));
}

export function startTournament(raw: Partial<TournamentConfig>): Snapshot {
  if (current?.status === "running") throw new Error("A tournament is already running");
  const config = normalizeConfig(raw);
  const state: TournamentState = {
    status: "running",
    config,
    startedAt: new Date().toISOString(),
    stopping: false,
    progress: { game: 1, games: config.games, round: 0, rounds: config.vortex ? 17 : 16, target: "" },
    roundsPerGame: config.vortex ? 17 : 16,
    participants: [],
    excluded: [],
    roster: rosterList(),
    standings: [],
    lastRound: null,
    games: [],
    history: [],
  };
  current = state;
  void run(state).catch((error: Error) => {
    state.status = "error";
    state.finishedAt = new Date().toISOString();
    state.error = error instanceof Error ? error.message : String(error);
  });
  return snapshot(state);
}

export function stopTournament(): Snapshot {
  if (current?.status === "running") current.stopping = true;
  return current ? snapshot(current) : emptySnapshot();
}

export function tournamentStatus(round?: number): Snapshot {
  if (!current) return emptySnapshot();
  if (round === undefined || !Number.isFinite(round)) return snapshot(current);
  return snapshot(current, Math.floor(round));
}

function normalizeConfig(raw: Partial<TournamentConfig>): TournamentConfig {
  const games = raw.games ?? 5;
  const robots = raw.robots ?? 5;
  const timerSeconds = 5;
  if (!Number.isInteger(games) || games < 1 || games > 50) throw new Error("games must be an integer from 1 to 50");
  if (robots !== 4 && robots !== 5) throw new Error("robots must be 4 or 5");
  const bots = raw.bots ?? TOURNAMENT_ROSTER;
  if (!Array.isArray(bots) || bots.length === 0 || bots.some((id) => !TOURNAMENT_ROSTER.includes(id)))
    throw new Error("bots must be a non-empty list from the roster");
  return {
    games,
    robots,
    mirrors: Boolean(raw.mirrors),
    vortex: Boolean(raw.vortex),
    timerSeconds,
    bots: [...new Set(bots)],
  };
}

function emptySnapshot(): Snapshot {
  return {
    status: "idle",
    config: null,
    stopping: false,
    completedRounds: 0,
    viewingRound: null,
    progress: { game: 1, games: 5, round: 0, rounds: 17, target: "" },
    roundsPerGame: 0,
    participants: [],
    excluded: [],
    roster: rosterList(),
    standings: [],
    lastRound: null,
    games: [],
  };
}

function snapshot(state: TournamentState, viewingRound: number | null = null): Snapshot {
  const { history, ...rest } = state;
  const completedRounds = Math.max(0, history.length - 1);
  let progress = state.progress;
  let standings = state.standings;
  let lastRound = state.lastRound;
  let viewed: number | null = null;
  if (viewingRound !== null && completedRounds > 0) {
    viewed = Math.min(Math.max(0, viewingRound), completedRounds - 1);
    const entry = history[viewed];
    progress = entry.progress;
    standings = entry.standings;
    lastRound = entry.lastRound;
  }
  return {
    ...rest,
    progress,
    standings: standings.map((entry) => ({ ...entry })),
    lastRound,
    participants: state.participants.map((entry) => ({ ...entry })),
    completedRounds,
    viewingRound: viewed,
  };
}

async function run(state: TournamentState): Promise<void> {
  let board = drawGame(state.config!);
  state.roundsPerGame = board.targets.length;
  await loadParticipants(state, board);
  state.history = [
    {
      progress: { ...state.progress },
      standings: state.standings.map((entry) => ({ ...entry })),
      lastRound: null,
    },
  ];
  await warmUp(state.participants);
  let cancelled = false;
  for (let game = 0; game < state.config!.games; game++) {
    if (state.stopping || cancelled) {
      cancelled = true;
      break;
    }
    if (game > 0) board = drawGame(state.config!);
    const gamePoints = new Map<string, number>();
    for (let round = 0; round < board.targets.length; round++) {
      if (state.stopping) {
        cancelled = true;
        break;
      }
      const target = board.targets[round];
      state.progress = {
        game: game + 1,
        games: state.config!.games,
        round: round + 1,
        rounds: board.targets.length,
        target: target.label,
      };
      const played = await playRound(
        state.participants,
        state.config!.timerSeconds,
        board,
        target,
        game + 1,
        round + 1,
        () => state.stopping,
      );
      if (!played.summary) {
        cancelled = true;
        break;
      }
      state.lastRound = played.summary;
      if (played.winner) {
        award(state, gamePoints, played.winner);
        board.robots = mergeRobots(board.robots, played.winner.end);
      }
      state.history.push({
        progress: { ...state.progress },
        standings: state.standings.map((entry) => ({ ...entry })),
        lastRound: played.summary,
      });
      await yieldToEventLoop();
    }
    if (cancelled) break;
    state.games.push({
      index: game + 1,
      quarters: board.quarters.map((q) => q.id),
      winner: uniqueLeader(gamePoints, state.standings),
      points: Object.fromEntries(gamePoints),
    });
    state.standings.sort(compareStandings);
  }
  state.stopping = false;
  state.status = cancelled ? "cancelled" : "finished";
  state.finishedAt = new Date().toISOString();
}

type WinnerOfRound = NonNullable<Awaited<ReturnType<typeof playRound>>["winner"]>;

function award(state: TournamentState, gamePoints: Map<string, number>, winner: WinnerOfRound): void {
  const entry = state.standings.find((standing) => standing.id === winner.solver)!;
  entry.points++;
  entry.totalMoves += winner.depth ?? 0;
  entry.totalTimeMs += winner.timeMs ?? 0;
  gamePoints.set(entry.id, (gamePoints.get(entry.id) ?? 0) + 1);
}

async function loadParticipants(state: TournamentState, board: GameBoard): Promise<void> {
  const request = requestFor(board, board.targets[0]);
  const { bots } = await listBots(request);
  const byId = new Map(bots.map((bot) => [bot.id, bot]));
  const enabled = TOURNAMENT_ROSTER.filter((id) => state.config?.bots.includes(id));
  state.participants = enabled.flatMap((id) => {
    const bot = byId.get(id);
    return bot?.compatible ? [{ id, name: bot.name, adapted: Boolean(bot.adapted) }] : [];
  });
  state.excluded = enabled.flatMap((id) => {
    const bot = byId.get(id);
    return bot?.compatible ? [] : [{ id, reason: bot?.reason ?? "unavailable" }];
  });
  if (state.participants.length === 0) throw new Error("No compatible bots for this variant");
  state.standings = state.participants.map((bot) => ({
    id: bot.id,
    name: bot.name,
    points: 0,
    totalMoves: 0,
    totalTimeMs: 0,
  }));
}

function requestFor(board: GameBoard, target: GameBoard["targets"][number]): SolveRequest {
  return {
    board: { hWalls: board.hWalls, vWalls: board.vWalls, robots: board.robots },
    quarters: board.quarters.map((quarter) => ({ id: quarter.id, color: quarter.color })),
    target,
  };
}

function compareStandings(a: Standing, b: Standing): number {
  return (
    b.points - a.points || a.totalMoves - b.totalMoves || a.totalTimeMs - b.totalTimeMs || a.name.localeCompare(b.name)
  );
}

function uniqueLeader(points: Map<string, number>, standings: Standing[]): string | null {
  const best = Math.max(0, ...points.values());
  if (best === 0) return null;
  const leaders = standings.filter((standing) => points.get(standing.id) === best);
  return leaders.length === 1 ? leaders[0].id : null;
}
