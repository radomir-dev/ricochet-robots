import type { GameBoard } from "./tournamentBoard";
import { drawGame, type TournamentConfig } from "./tournamentBoard";
import { mergeRobots, playRound, warmUp, yieldToEventLoop } from "./tournamentRun";
import type { Snapshot, Standing } from "./tournamentTypes";
import { listBots } from "./bots";
import type { SolveRequest } from "./boardRequest";

export { chooseWinner } from "./tournamentRun";
export type { GameSummary, Snapshot, Standing } from "./tournamentTypes";

export const TOURNAMENT_ROSTER = [
  "kevincox",
  "driftingdroids",
  "johnnoel",
  "srd",
  "srd-fast",
  "subgoal-decomposition",
  "fogleman",
  "kwazinator",
  "lireer",
  "lireer-ida",
  "naive-bfs",
];

interface TournamentState extends Omit<Snapshot, "status"> {
  status: "running" | "finished" | "error";
}

let current: TournamentState | null = null;

export function startTournament(raw: Partial<TournamentConfig>): Snapshot {
  if (current?.status === "running") throw new Error("A tournament is already running");
  const config = normalizeConfig(raw);
  const state: TournamentState = {
    status: "running",
    config,
    startedAt: new Date().toISOString(),
    progress: { game: 1, games: config.games, round: 0, rounds: config.vortex ? 17 : 16, target: "" },
    roundsPerGame: config.vortex ? 17 : 16,
    participants: [],
    excluded: [],
    standings: [],
    lastRound: null,
    games: [],
  };
  current = state;
  void run(state).catch((error: Error) => {
    state.status = "error";
    state.finishedAt = new Date().toISOString();
    state.error = error instanceof Error ? error.message : String(error);
  });
  return snapshot(state);
}

export function tournamentStatus(): Snapshot {
  return current ? snapshot(current) : emptySnapshot();
}

function normalizeConfig(raw: Partial<TournamentConfig>): TournamentConfig {
  const games = raw.games ?? 5;
  const robots = raw.robots ?? 5;
  const timerSeconds = raw.timerSeconds ?? 10;
  if (!Number.isInteger(games) || games < 1 || games > 50) throw new Error("games must be an integer from 1 to 50");
  if (robots !== 4 && robots !== 5) throw new Error("robots must be 4 or 5");
  if (!Number.isInteger(timerSeconds) || timerSeconds < 1 || timerSeconds > 300)
    throw new Error("timerSeconds must be an integer from 1 to 300");
  return { games, robots, mirrors: Boolean(raw.mirrors), vortex: Boolean(raw.vortex), timerSeconds };
}

function emptySnapshot(): Snapshot {
  return {
    status: "idle",
    config: null,
    progress: { game: 1, games: 5, round: 0, rounds: 17, target: "" },
    roundsPerGame: 0,
    participants: [],
    excluded: [],
    standings: [],
    lastRound: null,
    games: [],
  };
}

function snapshot(state: TournamentState): Snapshot {
  return { ...state, participants: state.participants.map((entry) => ({ ...entry })) };
}

async function run(state: TournamentState): Promise<void> {
  let board = drawGame(state.config!);
  state.roundsPerGame = board.targets.length;
  await loadParticipants(state, board);
  await warmUp(state.participants);
  for (let game = 0; game < state.config!.games; game++) {
    if (game > 0) board = drawGame(state.config!);
    state.games.push({ index: game + 1, quarters: board.quarters.map((q) => q.id), winner: null, points: {} });
    const gamePoints = new Map<string, number>();
    for (let round = 0; round < board.targets.length; round++) {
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
      );
      state.lastRound = played.summary;
      if (played.winner) {
        award(state, gamePoints, played.winner);
        board.robots = mergeRobots(board.robots, played.winner.end);
      }
      await yieldToEventLoop();
    }
    const summary = state.games[state.games.length - 1];
    summary.points = Object.fromEntries(gamePoints);
    summary.winner = uniqueLeader(gamePoints, state.standings);
    state.standings.sort(compareStandings);
  }
  state.status = "finished";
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
  state.participants = TOURNAMENT_ROSTER.flatMap((id) => {
    const bot = byId.get(id);
    return bot?.compatible ? [{ id, name: bot.name, adapted: Boolean(bot.adapted) }] : [];
  });
  state.excluded = TOURNAMENT_ROSTER.flatMap((id) => {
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
