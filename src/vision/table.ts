import "./styles.css";
import "./table.css";

interface RoundResult {
  solver: string;
  outcome: string;
  depth?: number;
  timeMs?: number;
  adapted?: boolean;
  note?: string;
}

interface Snapshot {
  status: "idle" | "running" | "finished" | "cancelled" | "error";
  stopping: boolean;
  completedRounds: number;
  viewingRound: number | null;
  config: {
    games: number;
    robots: 4 | 5;
    mirrors: boolean;
    vortex: boolean;
    timerSeconds: number;
    bots: string[];
  } | null;
  error?: string;
  progress: { game: number; games: number; round: number; rounds: number; target: string };
  roundsPerGame: number;
  participants: Array<{ id: string; name: string; adapted: boolean }>;
  excluded: Array<{ id: string; reason: string }>;
  roster: Array<{ id: string; name: string }>;
  standings: Array<{ id: string; name: string; points: number; totalMoves: number; totalTimeMs: number }>;
  lastRound: {
    game: number;
    round: number;
    rounds: number;
    target: { label: string; colour: string };
    winner: string | null;
    depth: number | null;
    timeMs: number | null;
    results: RoundResult[];
  } | null;
}

const statusLine = required<HTMLParagraphElement>("#tournament-status");
const startButton = required<HTMLButtonElement>("#t-start");
const stopButton = required<HTMLButtonElement>("#t-stop");
const prevButton = required<HTMLButtonElement>("#t-prev");
const nextButton = required<HTMLButtonElement>("#t-next");
const liveButton = required<HTMLButtonElement>("#t-live");
const viewingLabel = required<HTMLSpanElement>("#t-viewing");
const gamesInput = required<HTMLInputElement>("#t-games");
const robotsSelect = required<HTMLSelectElement>("#t-robots");
const mirrorsInput = required<HTMLInputElement>("#t-mirrors");
const vortexInput = required<HTMLInputElement>("#t-vortex");
const progressLabel = required<HTMLSpanElement>("#t-progress-label");
const progressCount = required<HTMLSpanElement>("#t-progress-count");
const progressBar = required<HTMLDivElement>("#t-progress-bar");
const standingsBody = required<HTMLTableSectionElement>("#t-standings");
const excludedLine = required<HTMLParagraphElement>("#t-excluded");

let settingsLoaded = false;
let selectionLoaded = false;
let selected = new Set<string>();
let latest: Snapshot | null = null;
let viewRound: number | null = null;

function required<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`${selector} is missing from the page`);
  return element;
}

async function refresh(): Promise<void> {
  try {
    const query = viewRound === null ? "" : `?round=${viewRound}`;
    const response = await fetch(`/api/tournament/status${query}`, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(await response.text());
    render((await response.json()) as Snapshot);
  } catch (error) {
    statusLine.textContent = `Cannot reach the server: ${error instanceof Error ? error.message : String(error)}`;
  }
}

function render(next: Snapshot): void {
  latest = next;
  if (next.viewingRound === null && viewRound !== null) viewRound = null;
  if (next.config && !settingsLoaded) {
    settingsLoaded = true;
    gamesInput.value = String(next.config.games);
    robotsSelect.value = String(next.config.robots);
    mirrorsInput.checked = next.config.mirrors;
    vortexInput.checked = next.config.vortex;
  }
  if (!selectionLoaded && next.roster.length > 0) {
    selectionLoaded = true;
    const enabled = next.config?.bots ?? next.roster.map((entry) => entry.id);
    selected = new Set(enabled);
  }
  const running = next.status === "running";
  startButton.disabled = running;
  startButton.textContent = running ? "Running…" : next.status === "idle" ? "Start tournament" : "Start new tournament";
  stopButton.disabled = !running || next.stopping;
  stopButton.textContent = next.stopping ? "Stopping…" : "Stop tournament";
  renderRoundNav(next);
  renderProgress(next);
  renderStandings(next);
  statusLine.textContent =
    next.status === "error"
      ? `Error: ${next.error ?? "unknown"}`
      : next.status === "finished"
        ? "Finished."
        : next.status === "cancelled"
          ? "Stopped."
          : running
            ? next.stopping
              ? "Stopping…"
              : "Running…"
            : "Choose a variant and start.";
}

function selectedBots(): string[] {
  return [...selected];
}

function renderRoundNav(next: Snapshot): void {
  const viewing = next.viewingRound;
  prevButton.disabled = viewing === null ? next.completedRounds <= 0 : viewing <= 0;
  nextButton.disabled = viewing === null;
  liveButton.disabled = viewing === null;
  viewingLabel.textContent =
    viewing === null ? "Live" : viewing === 0 ? "Before start" : `After round ${viewing} / ${next.completedRounds}`;
}

function renderProgress(next: Snapshot): void {
  const total = (next.config?.games ?? 0) * next.roundsPerGame;
  if (!next.config || total === 0) {
    progressLabel.textContent = next.status === "idle" ? "Not started" : "Preparing…";
    progressCount.textContent = "";
    progressBar.style.width = "0%";
    return;
  }
  const viewing = next.viewingRound !== null;
  const done = viewing
    ? (next.progress.game - 1) * next.roundsPerGame + next.progress.round
    : next.status === "finished"
      ? total
      : (next.progress.game - 1) * next.roundsPerGame + next.progress.round;
  progressBar.style.width = `${Math.round((done / total) * 100)}%`;
  progressCount.textContent = `${done} / ${total} rounds`;
  if (viewing) {
    progressLabel.textContent =
      next.progress.round === 0
        ? "Before any round"
        : `History · Game ${next.progress.game} / ${next.progress.games} · Round ${next.progress.round} / ${next.progress.rounds} · ${next.progress.target}`;
  } else if (next.status === "finished") {
    progressLabel.textContent = `Finished — ${next.config.games} game${next.config.games === 1 ? "" : "s"}`;
  } else if (next.status === "cancelled") {
    progressLabel.textContent = `Stopped — game ${next.progress.game} / ${next.progress.games}, round ${next.progress.round} / ${next.progress.rounds}`;
  } else if (next.progress.round === 0) {
    progressLabel.textContent = "Preparing bots…";
  } else {
    progressLabel.textContent = `Game ${next.progress.game} / ${next.progress.games} · Round ${next.progress.round} / ${next.progress.rounds} · ${next.progress.target}`;
  }
}

function renderStandings(next: Snapshot): void {
  standingsBody.replaceChildren();
  if (next.roster.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 8;
    cell.className = "hint";
    cell.textContent = "Loading bots…";
    row.append(cell);
    standingsBody.append(row);
    return;
  }
  const running = next.status === "running";
  const standings = new Map(next.standings.map((entry) => [entry.id, entry]));
  const lastRound = new Map((next.lastRound?.results ?? []).map((result) => [result.solver, result]));
  const ordered = [
    ...next.standings.map((entry) => next.roster.find((bot) => bot.id === entry.id)).filter(Boolean),
    ...next.roster.filter((entry) => !standings.has(entry.id)),
  ] as Snapshot["roster"];
  ordered.forEach((bot) => {
    const standing = standings.get(bot.id);
    const rank = standing ? next.standings.findIndex((entry) => entry.id === bot.id) + 1 : 0;
    const row = document.createElement("tr");
    if (rank === 1 && (standing?.points ?? 0) > 0) row.className = "leader";

    const checkCell = document.createElement("td");
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = selected.has(bot.id);
    box.disabled = running;
    box.setAttribute("aria-label", `Play ${bot.name}`);
    box.addEventListener("change", () => {
      if (box.checked) selected.add(bot.id);
      else selected.delete(bot.id);
    });
    checkCell.append(box);
    row.append(checkCell);

    const average = standing && standing.points > 0 ? `${(standing.totalTimeMs / standing.points).toFixed(1)} ms` : "—";
    const last = lastRound.get(bot.id);
    const lastMoves = last ? (last.outcome === "ok" ? String(last.depth ?? 0) : outcomeLabel(last.outcome)) : "—";
    const lastTime = last?.outcome === "ok" ? `${(last.timeMs ?? 0).toFixed(1)} ms` : "—";
    const values = [
      rank > 0 ? String(rank) : "—",
      bot.name,
      String(standing?.points ?? 0),
      average,
      standing && standing.points > 0 ? String(standing.totalMoves) : "—",
      lastMoves,
      lastTime,
    ];
    for (const value of values) {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.append(cell);
    }
    standingsBody.append(row);
  });
  if (next.excluded.length > 0 && next.status !== "idle") {
    excludedLine.hidden = false;
    excludedLine.textContent = `Not eligible: ${next.excluded.map((entry) => `${entry.id} (${entry.reason})`).join(", ")}`;
  } else {
    excludedLine.hidden = true;
  }
}

function outcomeLabel(outcome: string): string {
  if (outcome === "no-solution") return "no solution";
  if (outcome === "skipped") return "too late";
  return outcome;
}

startButton.addEventListener("click", async () => {
  const bots = selectedBots();
  if (bots.length === 0) {
    statusLine.textContent = "Select at least one bot.";
    return;
  }
  startButton.disabled = true;
  statusLine.textContent = "Starting…";
  viewRound = null;
  try {
    const response = await fetch("/api/tournament/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        games: Number(gamesInput.value),
        robots: Number(robotsSelect.value),
        mirrors: mirrorsInput.checked,
        vortex: vortexInput.checked,
        bots,
      }),
    });
    if (!response.ok) throw new Error(await response.text());
    settingsLoaded = true;
    render((await response.json()) as Snapshot);
  } catch (error) {
    statusLine.textContent = `Cannot start: ${error instanceof Error ? error.message : String(error)}`;
    startButton.disabled = false;
  }
});

stopButton.addEventListener("click", async () => {
  stopButton.disabled = true;
  try {
    const response = await fetch("/api/tournament/stop", { method: "POST" });
    if (!response.ok) throw new Error(await response.text());
    render((await response.json()) as Snapshot);
  } catch (error) {
    statusLine.textContent = `Cannot stop: ${error instanceof Error ? error.message : String(error)}`;
  }
});

prevButton.addEventListener("click", () => {
  if (!latest) return;
  const viewing = latest.viewingRound;
  const target = viewing === null ? latest.completedRounds - 1 : viewing - 1;
  if (target < 0) return;
  viewRound = target;
  void refresh();
});

nextButton.addEventListener("click", () => {
  if (!latest || latest.viewingRound === null) return;
  const target = latest.viewingRound + 1;
  viewRound = target >= latest.completedRounds ? null : target;
  void refresh();
});

liveButton.addEventListener("click", () => {
  viewRound = null;
  void refresh();
});

void refresh();
setInterval(() => void refresh(), 500);

export type { Snapshot };
