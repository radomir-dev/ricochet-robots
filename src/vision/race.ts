import "./styles.css";
import "./race.css";
import "../board/board.css";
import "../board/player.css";
import { mountPuzzle, type Solution } from "../board/index.js";
import type { HtmlBoard } from "../board/index.js";
import type { SolutionPlayer } from "../board/index.js";
import { puzzleOf } from "./browser/puzzle";
import { QUARTERS, type Quarter } from "./cv/quarters";
import { boardTargets, locateTarget, type BoardTarget } from "./cv/shareLink";
import type { CenterSymbol } from "./cv/centerSymbol";
import type { Point } from "./cv/homography";
import type { TargetShape } from "./cv/quarterTargets";
import type { Board, Cell, RobotColor } from "./solver/boardState";

interface Sample {
  file: string;
  created?: string;
}

interface Note {
  remove?: boolean;
  corners?: Point[] | null;
  robots?: Board["robots"] | null;
  center?: CenterChoice | null;
  quarters?: string[] | null;
}

type CenterChoice = { colour: RobotColor | "any"; shape: TargetShape | "vortex" };

interface Scan {
  autoCorners: Point[] | null;
  board: { hWalls: number[]; vWalls: number[]; robots: Board["robots"] };
  quarters: Array<{ id: string; color: string }>;
  centerSymbol: (CenterSymbol & { cell: Cell }) | null;
  targets: BoardTarget[];
  chosen: number;
}

interface BotInfo {
  id: string;
  name: string;
  author?: string;
  url?: string;
  summary?: string;
  compatible?: boolean;
  adapted?: boolean;
  reason?: string;
}

interface RaceResult {
  solver: string;
  link: string | null;
  solution: Solution | null;
  missing?: boolean;
  depth?: number;
  timeMs?: number;
  complete?: boolean;
  adapted?: boolean;
  unsupported?: string;
  error?: string;
}

interface Racer {
  bot: BotInfo;
  status: "incompatible" | "ready" | "thinking" | "finished";
  result?: RaceResult;
}

interface CardElements {
  button: HTMLButtonElement;
  name: HTMLSpanElement;
  time: HTMLSpanElement;
  status: HTMLSpanElement;
}

interface RaceState {
  body: Record<string, unknown>;
  racers: Racer[];
  running: boolean;
}

const SHAPE_NAME: Record<CenterSymbol["shape"], TargetShape | "vortex"> = {
  planet: "square",
  triangle: "triangle",
  moon: "circle",
  star: "hex",
  vortex: "vortex",
};
const MOVES_TIMEOUT = 70_000;

const boardHost = document.querySelector<HTMLDivElement>("#race-board")!;
const sampleSelect = document.querySelector<HTMLSelectElement>("#sample-select")!;
const boardLabel = document.querySelector<HTMLParagraphElement>("#race-board-label")!;
const playerHost = document.querySelector<HTMLElement>("#race-player")!;
const playerHint = document.querySelector<HTMLParagraphElement>("#race-player-hint")!;
const playerMeta = document.querySelector<HTMLParagraphElement>("#race-player-meta")!;
const credit = document.querySelector<HTMLParagraphElement>("#race-credit")!;
const startButton = document.querySelector<HTMLButtonElement>("#race-start")!;
const progress = document.querySelector<HTMLSpanElement>("#race-progress")!;
const message = document.querySelector<HTMLParagraphElement>("#race-message")!;
const cardsHost = document.querySelector<HTMLDivElement>("#race-cards")!;

let samples: Sample[] = [];
let notes: Record<string, Note> = {};
let currentSample = 0;
let version = 0;
let state: RaceState | null = null;
let board: HtmlBoard | null = null;
let player: SolutionPlayer | null = null;
let selectedId: string | null = null;
const cards = new Map<string, CardElements>();

async function api<T>(path: string, body?: unknown, timeoutMs = 30_000): Promise<T> {
  const response = await fetch(path, {
    ...(body === undefined
      ? {}
      : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(await response.text());
  return response.json() as Promise<T>;
}

function choiceOf(symbol: CenterSymbol | null): CenterChoice | null {
  if (!symbol) return null;
  return symbol.color === "vortex"
    ? { colour: "any", shape: "vortex" }
    : { colour: symbol.color, shape: SHAPE_NAME[symbol.shape] };
}

function quartersFor(scan: Scan, ids: string[]): Quarter[] {
  const wanted = ids.length === 4 ? ids : scan.quarters.map((quarter) => quarter.id);
  return wanted.map((id) => QUARTERS.find((quarter) => quarter.id === id) ?? QUARTERS[0]!);
}

function targetFor(scan: Scan, override: CenterChoice | null, ids: string[]): BoardTarget | undefined {
  const changed = ids.length === 4 && !ids.every((id, slot) => id === scan.quarters[slot]?.id);
  if (!override && !changed) return scan.targets[scan.chosen] ?? scan.targets[0];
  const quarters = quartersFor(scan, ids);
  const targets = changed ? boardTargets(quarters) : scan.targets;
  const want = override ?? choiceOf(scan.centerSymbol);
  if (!want) return targets[0];
  const found = locateTarget(quarters, want.colour, want.shape);
  if (!found) return undefined;
  return targets.find((target) => target.cell.x === found.cell.x && target.cell.y === found.cell.y) ?? found;
}

function formatTime(ms?: number): string {
  if (ms === undefined) return "";
  if (ms < 1000) return `${ms < 10 ? ms.toFixed(1) : Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(1)} s`;
}

function botName(bot: BotInfo): string {
  return bot.id === "kevincox" ? "Kevin Cox" : bot.name;
}

function resetPlayer(): void {
  selectedId = null;
  playerHost.hidden = true;
  player?.setSolution(null);
  credit.hidden = true;
  credit.replaceChildren();
  playerMeta.textContent = "";
}

function buildCards(racers: Racer[]): void {
  cardsHost.replaceChildren();
  cards.clear();
  for (const racer of racers) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "racer-card";
    button.dataset.solver = racer.bot.id;
    const head = document.createElement("span");
    head.className = "racer-head";
    const name = document.createElement("span");
    name.className = "racer-name";
    name.textContent = botName(racer.bot);
    const time = document.createElement("span");
    time.className = "racer-time";
    const status = document.createElement("span");
    status.className = "racer-status";
    head.append(name, time);
    const summary = document.createElement("span");
    summary.className = "racer-summary";
    summary.textContent = racer.bot.summary ?? "";
    button.append(head, summary, status);
    button.addEventListener("click", () => selectRacer(racer.bot.id));
    cardsHost.append(button);
    cards.set(racer.bot.id, { button, name, time, status });
    updateCard(racer);
  }
}

function updateCard(racer: Racer): void {
  const elements = cards.get(racer.bot.id);
  if (!elements) return;
  const { button, time, status } = elements;
  const result = racer.result;
  button.classList.remove("clickable", "selected", "unavailable", "thinking", "done", "empty", "error");
  button.classList.toggle("selected", selectedId === racer.bot.id);
  let title = racer.bot.reason ?? "";
  let timeText = "";
  let statusText = "";

  if (racer.status === "incompatible") {
    button.classList.add("unavailable");
    statusText = "Can't solve this board";
  } else if (racer.status === "ready") {
    statusText = "Ready";
  } else if (racer.status === "thinking") {
    button.classList.add("thinking");
    statusText = "Thinking…";
  } else if (result?.solution) {
    button.classList.add("done", "clickable");
    const moves = result.depth ?? result.solution.moves ?? result.solution.steps?.length ?? 0;
    statusText = `${moves} move${moves === 1 ? "" : "s"}${result.adapted ? " · black fixed" : ""}`;
    timeText = formatTime(result?.timeMs);
    title = result.adapted ? "Click to replay. Black robot kept still." : "Click to replay this solution";
  } else if (result?.unsupported) {
    button.classList.add("unavailable");
    statusText = "Unsupported";
    timeText = formatTime(result?.timeMs);
    title = result.unsupported;
  } else if (result?.error) {
    button.classList.add("error");
    statusText = "Failed";
    timeText = formatTime(result?.timeMs);
    title = result.error;
  } else {
    button.classList.add("empty");
    statusText = result?.complete === false ? "Stopped without a solution" : "No solution";
    timeText = formatTime(result?.timeMs);
    title = result?.missing ? "The board is missing robots" : statusText;
  }
  status.textContent = statusText;
  time.textContent = timeText;
  button.title = title;
}

function selectRacer(id: string): void {
  const racer = state?.racers.find((entry) => entry.bot.id === id);
  if (!racer?.result?.solution || !player) return;
  selectedId = id;
  for (const entry of state!.racers) updateCard(entry);
  const steps = racer.result.solution.steps?.length ?? 0;
  const stepsList = playerHost.querySelector<HTMLOListElement>(".player-steps");
  stepsList?.style.setProperty("--step-rows", String(Math.max(1, Math.ceil(steps / 2))));
  player.setSolution(racer.result.solution);
  playerHost.hidden = false;
  playerHint.hidden = true;
  renderPlayerInfo(racer);
}

function externalLink(url: string, label: string): HTMLAnchorElement {
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener";
  link.textContent = label;
  return link;
}

function renderPlayerInfo(racer: Racer): void {
  const result = racer.result!;
  const moves = result.depth ?? result.solution?.moves ?? result.solution?.steps?.length ?? 0;
  const parts = [`${moves} move${moves === 1 ? "" : "s"}`];
  if (result.timeMs !== undefined) parts.push(formatTime(result.timeMs));
  if (result.complete === false) parts.push("not proven optimal");
  if (result.adapted) parts.push("black robot kept still");
  playerMeta.textContent = parts.join(" · ");

  credit.replaceChildren();
  if (racer.bot.id === "kevincox") {
    credit.append(
      document.createTextNode("Solution found with the algorithm by "),
      externalLink("https://kevincox.ca/", "Kevin Cox"),
    );
    if (result.link) {
      credit.append(document.createTextNode(". Check his solver "), externalLink(result.link, "for this board"));
    }
  } else {
    credit.append(document.createTextNode("Solution found with "));
    if (racer.bot.url) credit.append(externalLink(racer.bot.url, racer.bot.name));
    else credit.append(document.createTextNode(racer.bot.name));
    if (racer.bot.author && racer.bot.author !== racer.bot.name) {
      credit.append(document.createTextNode(` by ${racer.bot.author}`));
    }
  }
  credit.hidden = false;
}

async function startRace(): Promise<void> {
  if (!state || state.running) return;
  const compatible = state.racers.filter((racer) => racer.bot.compatible !== false);
  if (!compatible.length) return;
  const run = ++version;
  const context = state;
  context.running = true;
  resetPlayer();
  playerHint.hidden = false;
  playerHint.textContent = "Racing…";
  for (const racer of context.racers) {
    if (racer.bot.compatible !== false) {
      racer.status = "thinking";
      racer.result = undefined;
    }
    updateCard(racer);
  }
  startButton.disabled = true;
  startButton.textContent = "Racing…";
  progress.textContent = `0 / ${compatible.length}`;
  let done = 0;

  const jobs = compatible.map(async (racer) => {
    let result: RaceResult;
    try {
      result = await api<RaceResult>("/api/solve", { ...context.body, solver: racer.bot.id }, MOVES_TIMEOUT);
    } catch (error) {
      result = {
        solver: racer.bot.id,
        link: null,
        solution: null,
        error: error instanceof Error ? error.message : String(error),
      };
    }
    if (run !== version) return;
    racer.result = result;
    racer.status = "finished";
    done += 1;
    updateCard(racer);
    progress.textContent = `${done} / ${compatible.length}`;
  });

  await Promise.all(jobs);
  if (run !== version) return;
  context.running = false;
  startButton.disabled = false;
  startButton.textContent = "Start again";
  playerHint.textContent = "Click a solver card to replay its solution.";
}

function showMessage(text: string): void {
  message.hidden = !text;
  message.textContent = text;
}

async function loadSample(index: number): Promise<void> {
  if (!samples.length) return;
  const token = ++version;
  currentSample = Math.min(Math.max(index, 0), samples.length - 1);
  const sample = samples[currentSample]!;
  sampleSelect.value = String(currentSample);
  const url = new URL(location.href);
  url.searchParams.set("sample", String(currentSample + 1));
  history.replaceState(null, "", url);

  state = null;
  runningCleanup();
  boardLabel.textContent = sample.file + (sample.created ? ` · ${sample.created.slice(0, 10)}` : "");
  playerHint.hidden = false;
  playerHint.textContent = "Loading board…";
  progress.textContent = "";
  startButton.disabled = true;
  startButton.textContent = "Start";
  showMessage("");
  cardsHost.replaceChildren();
  cards.clear();

  try {
    const entry = notes[sample.file];
    const corners = entry?.corners ?? null;
    const scan = await api<Scan>("/api/scan", { file: sample.file, corners });
    if (token !== version) return;
    const manual = Array.isArray(corners) && corners.length === 4;
    if (scan.autoCorners === null && !manual) {
      showMessage("I did not find the corners of the board in this photo.");
      playerHint.textContent = "Open Board review to set corners for this photo.";
      return;
    }
    const ids = entry?.quarters?.length === 4 ? [...entry.quarters] : scan.quarters.map((quarter) => quarter.id);
    const target = targetFor(scan, entry?.center ?? null, ids);
    if (!target) {
      showMessage("I could not determine the target for this board.");
      playerHint.textContent = "Open Board review to set the centre symbol.";
      return;
    }
    const quarters = quartersFor(scan, ids);
    const positions: Board["robots"] = { ...scan.board.robots, ...entry?.robots };
    const puzzle = puzzleOf(
      {
        board: { hWalls: scan.board.hWalls, vWalls: scan.board.vWalls, robots: positions },
        quarters,
        target,
      },
      quarters,
    );
    boardHost.replaceChildren();
    const boardElement = document.createElement("div");
    boardElement.className = "race-board-canvas";
    boardHost.append(boardElement);
    const mounted = mountPuzzle(boardElement, playerHost, puzzle);
    board = mounted.board;
    player = mounted.player;
    resetPlayer();

    const body = {
      board: { hWalls: scan.board.hWalls, vWalls: scan.board.vWalls, robots: positions },
      quarters: quarters.map((quarter) => ({ id: quarter.id, color: quarter.color })),
      target,
    };
    const response = await api<{ bots: BotInfo[] }>("/api/bots", body);
    if (token !== version) return;
    const racers: Racer[] = response.bots.map((bot) => ({
      bot,
      status: bot.compatible === false ? "incompatible" : "ready",
    }));
    state = { body, racers, running: false };
    buildCards(racers);
    const eligible = racers.filter((racer) => racer.bot.compatible !== false).length;
    startButton.disabled = eligible === 0;
    progress.textContent = eligible ? `${eligible} solvers ready` : "No solver can solve this board";
    playerHint.textContent = eligible
      ? "Press Start to run every compatible solver."
      : "This board has no solver in the current field.";
  } catch (error) {
    if (token !== version) return;
    showMessage(`Could not load this board: ${error instanceof Error ? error.message : String(error)}`);
    playerHint.textContent = "Try another board.";
  }
}

function runningCleanup(): void {
  resetPlayer();
  board?.destroy();
  player?.destroy();
  board = null;
  player = null;
  boardHost.replaceChildren();
}

function boot(): void {
  const requested = Number.parseInt(new URLSearchParams(location.search).get("sample") ?? "1", 10);
  void Promise.all([api<Sample[]>("/api/samples"), api<Record<string, Note>>("/api/notes")]).then(
    ([loadedSamples, loadedNotes]) => {
      samples = loadedSamples;
      notes = loadedNotes;
      sampleSelect.replaceChildren();
      samples.forEach((sample, index) => {
        const option = document.createElement("option");
        option.value = String(index);
        option.textContent = `${index + 1}. ${sample.file}`;
        sampleSelect.append(option);
      });
      sampleSelect.addEventListener("change", () => void loadSample(Number(sampleSelect.value)));
      startButton.addEventListener("click", () => void startRace());
      if (!samples.length) {
        boardLabel.textContent = "No examples";
        showMessage("No photos are available.");
        return;
      }
      void loadSample(Number.isFinite(requested) ? requested - 1 : 0);
    },
  );
}

void boot();
