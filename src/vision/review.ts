import "./styles.css";
import "./review.css";
import { isCellTaken, type Board, type Cell, type RobotColor } from "./solver/boardState";
import type { CenterSymbol } from "./cv/centerSymbol";
import type { Point } from "./cv/homography";
import { QUARTERS, type Quarter } from "./cv/quarters";
import { boardTargets, locateTarget, type BoardTarget } from "./cv/shareLink";
import type { TargetShape } from "./cv/quarterTargets";
import { createQuarterPicker } from "./ui/quarterPicker";
import { openSymbolPicker, type SymbolChoice } from "./ui/symbolPicker";
import { robotCount } from "./solver/boardState";
import { useCheckbox, useLocalStorage } from "./ui/userPrefs";
import { CornerPicker, photoMarkers } from "./ui/cornerPicker";
import { HtmlBoard, ROBOT_COLORS_CSS } from "../board/index.js";
import "../board/board.css";
import { SolutionPlayer, type Solution } from "../board/index.js";

interface Sample {
  file: string;
  created?: string;
}

type CenterOverride = SymbolChoice;

interface Note {
  note: string;
  updatedAt?: string;
  remove?: boolean;
  verified?: boolean;
  corners: Point[] | null;
  autoCorners?: Point[] | null;
  robots?: Board["robots"] | null;
  detected?: { corners: Point[] | null; robots: Board["robots"] | null } | null;
  center?: CenterOverride | null;
  quarters?: string[] | null;
  walls?: { hWalls: number[]; vWalls: number[] } | null;
}

interface Target {
  label: string;
  cell: Cell;
  colour: RobotColor | "any";
}

interface Scan {
  corners: Point[];
  autoCorners: Point[] | null;
  board: { hWalls: number[]; vWalls: number[]; robots: Board["robots"] };
  quarters: Array<{ id: string; color: string }>;
  centerSymbol: (CenterSymbol & { cell: Cell }) | null;
  centerOffset: Cell;
  grid: { xs: number[]; ys: number[] };
  photoGrid?: { xs: number[]; ys: number[] };
  mirrors: Array<{ x: number; y: number; left: boolean; colour: RobotColor }>;
  targets: Target[];
  chosen: number;
  link: string | null;
  solution: Solution | null;
  local?: boolean;
  warped: string;
}

const pickerCanvas = required<HTMLCanvasElement>("#picker");
const nameLabel = required<HTMLParagraphElement>("#sample-name");
const counter = required<HTMLSpanElement>("#counter");
const recognizedLabel = required<HTMLParagraphElement>("#recognized");
const firstButton = required<HTMLButtonElement>("#first");
const prevButton = required<HTMLButtonElement>("#prev");
const nextButton = required<HTMLButtonElement>("#next");
const lastButton = required<HTMLButtonElement>("#last");
const saveStatus = required<HTMLSpanElement>("#save-status");
const showPhoto = required<HTMLInputElement>("#show-photo");
const removeButton = required<HTMLButtonElement>("#remove");
const removeConfirm = required<HTMLSpanElement>("#remove-confirm");
const removeYes = required<HTMLButtonElement>("#remove-yes");
const removeNo = required<HTMLButtonElement>("#remove-no");
const verifiedButton = required<HTMLButtonElement>("#verified");
const coordsInput = required<HTMLInputElement>("#coords");
const gridInput = required<HTMLInputElement>("#grid");
const credit = required<HTMLParagraphElement>("#credit");
const botSelect = required<HTMLSelectElement>("#bot-select");
const botSolveButton = required<HTMLButtonElement>("#bot-solve");
const botStatus = required<HTMLSpanElement>("#bot-status");
const fileInput = required<HTMLInputElement>("#file-input");
const pickPasteButton = required<HTMLButtonElement>("#pick-paste");
const pickLinkButton = required<HTMLButtonElement>("#pick-link");
const pickCameraButton = required<HTMLButtonElement>("#pick-camera");
const cameraDialog = required<HTMLDialogElement>("#camera");
const cameraVideo = required<HTMLVideoElement>("#camera-video");
const cameraShot = required<HTMLButtonElement>("#camera-shot");
const cameraCancel = required<HTMLButtonElement>("#camera-cancel");
const playback = required<HTMLDivElement>("#playback");
const solving = required<HTMLSpanElement>("#solving");
const boardCover = required<HTMLDivElement>("#board-cover");
const boardMissing = required<HTMLDivElement>("#board-missing");
const recoverBar = required<HTMLDivElement>("#recover");
const recoverText = required<HTMLSpanElement>("#recover-text");
const recoverSkip = required<HTMLButtonElement>("#recover-skip");
const recoverReload = required<HTMLButtonElement>("#recover-reload");
const quarterPicker = createQuarterPicker(required<HTMLDivElement>("#quarters"), (ids) => {
  quarterIds = ids;
  unverify();
  void paint();
  scheduleSave();
});
const robotTray = required<HTMLDivElement>("#robot-tray");
const prevState = required<HTMLSpanElement>("#prev-state");
const nextState = required<HTMLSpanElement>("#next-state");

const htmlBoardRoot = required<HTMLDivElement>("#flat-html");

const htmlBoard = new HtmlBoard(
  htmlBoardRoot,
  () => dragBoard(),
  () => {
    player.stop();
    htmlBoard.setRobotsOnly(robots);
  },
  () => openSymbolPicker(htmlBoardRoot, chooseSymbol),
);

const stepRows = required<HTMLOListElement>("#steps");

const player = new SolutionPlayer(
  playback,
  {
    setRobotsOnly: (next, syncPlacks = true) => {
      // Playback only moves the tokens; `robots` stays the puzzle the solution was built from.
      htmlBoard.setRobotsOnly(next, syncPlacks);
    },
    setPlacks: (placks) => {
      htmlBoard.setPlacks(placks);
    },
    setMoving: (moving) => {
      htmlBoard.setMoving(moving);
    },
    setTrailFade: (ms) => htmlBoard.setTrailFade(ms),
    attention: (from, to) => htmlBoard.attention(from, to),
    endCue: () => htmlBoard.endCue(),
  },
  () => robots,
);

function dragBoard(): void {
  unverify();
  const picked = htmlBoard.getRobots();
  player.stop();
  robots = picked as typeof robots;
  htmlBoard.setRobotsOnly(picked);
  renderTray();
  void resolve();
  scheduleSave();
}

let samples: Sample[] = [];
let notes: Record<string, Note> = {};
let current = 0;
let picker: CornerPicker | null = null;
let scan: Scan | null = null;
let robots: Board["robots"] = emptyRobots();
let detectedRobots: Board["robots"] | null = null;
let quarterIds: string[] = [];
let dirty = false;
let timer = 0;
let saveTimer = 0;
let loadToken = 0;
let manualCorners = false;

interface BotOption {
  id: string;
  name: string;
  version?: string;
  author?: string;
  licence?: string;
  url?: string;
  compatible?: boolean;
  reason?: string;
}

interface BotEntry {
  link?: string | null;
  solution?: Solution | null;
  missing?: boolean;
  depth?: number;
  states?: number;
  timeMs?: number;
  complete?: boolean;
  adapted?: boolean;
  unsupported?: string;
  error?: string;
}

let bots: BotOption[] = [];
let selectedBot = "kevincox";
let botsKey = "";
let botsLoadingKey = "";
let botsToken = 0;
let activeBoardKey = "";
let kevinRunning = false;
let resolveToken = 0;
const runningBots = new Set<string>();
const botEntries = new Map<string, BotEntry>();

function required<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`${selector} is missing from the page`);
  return element;
}

function emptyRobots(): Board["robots"] {
  return { red: null, yellow: null, green: null, blue: null, black: null };
}

const API_TIMEOUT = 30_000;
const BOT_API_TIMEOUT = 70_000;

async function api<T>(path: string, body?: unknown, timeoutMs = API_TIMEOUT): Promise<T> {
  const response = await fetch(path, {
    ...(body === undefined
      ? {}
      : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) throw new Error(await response.text());
  return response.json() as Promise<T>;
}

async function boot(): Promise<void> {
  [samples, notes] = await Promise.all([api<Sample[]>("/api/samples"), api<Record<string, Note>>("/api/notes")]);
  const requested = Number.parseInt(new URLSearchParams(location.search).get("sample") ?? "1", 10);
  show(Number.isFinite(requested) ? requested - 1 : 0);
}

function show(index: number): void {
  if (!samples.length) return;
  current = Math.min(Math.max(index, 0), samples.length - 1);
  const sample = samples[current];
  const entry = notes[sample.file];
  centerOverride = entry?.center ?? null;
  quarterIds = entry?.quarters?.length === 4 ? [...entry.quarters] : [];

  nameLabel.textContent = sample.file + (sample.created ? ` · ${sample.created.slice(0, 10)}` : "");
  counter.textContent = `${current + 1} / ${samples.length}`;
  const url = new URL(location.href);
  url.searchParams.set("sample", String(current + 1));
  history.replaceState(null, "", url);
  firstButton.disabled = current === 0;
  prevButton.disabled = current === 0;
  nextButton.disabled = current === samples.length - 1;
  lastButton.disabled = current === samples.length - 1;
  coordsInput.checked = coordsPref.get();
  htmlBoard.setShowCoords(coordsPref.get());
  htmlBoardRoot.hidden = false;
  pickerCanvas.hidden = false;
  detectedRobots = null;
  setVerified(entry?.verified ?? false);
  document.body.classList.toggle("marked-remove", entry?.remove ?? false);
  setRemoveConfirm(false);
  window.clearTimeout(saveTimer);
  dirty = false;
  saveStatus.textContent = "";
  recognizedLabel.textContent = "Reading board…";

  // Hide the previous sample behind a neutral cover while the next one loads.
  picker?.destroy();
  picker = null;
  player.setSolution(null);
  playback.hidden = true;
  credit.hidden = true;
  solving.hidden = true;
  playback.classList.remove("solving");
  scan = null;
  robots = emptyRobots();
  selectedBot = "kevincox";
  bots = [];
  botsKey = "";
  botsLoadingKey = "";
  activeBoardKey = "";
  kevinRunning = false;
  runningBots.clear();
  botEntries.clear();
  resolveToken++;
  renderBotSelect();
  botStatus.textContent = "";
  botSolveButton.hidden = true;
  armedColour = null;
  renderTray();

  const token = ++loadToken;
  const corners = entry?.corners ?? null;
  const readyNow = imageCache.has(sample.file) && scanCache.has(scanKey(sample.file, corners));
  if (!readyNow) boardCover.hidden = false;

  window.clearTimeout(recoverTimer);
  recoverTimer = window.setTimeout(() => {
    if (token === loadToken) showRecovery("Reading this board is taking unusually long.");
  }, 20_000);

  loadImage(sample.file)
    .then((image) => {
      if (token !== loadToken) return;
      picker?.destroy();
      const initial = corners ?? insetCorners(image.naturalWidth, image.naturalHeight);
      picker = new CornerPicker(pickerCanvas, image, initial, onCornersMoved);
      picker.setShowGrid(gridPref.get());
      void rescan(corners ? picker.corners : null);
    })
    .catch(() => {
      if (token !== loadToken) return;
      nameLabel.textContent = `${sample.file} — photo is missing`;
      recognizedLabel.textContent = "This photo is no longer on disk.";
      solving.hidden = true;
      playback.classList.remove("solving");
      boardCover.hidden = true;
      showRecovery(`${sample.file} could not be loaded.`);
    });
}

const imageCache = new Map<string, HTMLImageElement>();
const IMAGE_CACHE_LIMIT = 8;

function loadImage(file: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(file);
  if (cached) return Promise.resolve(cached);

  return new Promise((done, reject) => {
    const image = new Image();
    image.onload = () => {
      imageCache.set(file, image);
      while (imageCache.size > IMAGE_CACHE_LIMIT) imageCache.delete(imageCache.keys().next().value as string);
      done(image);
    };
    image.onerror = () => reject(new Error("image failed"));
    image.src = `/api/image/${encodeURIComponent(file)}`;
  });
}

const scanCache = new Map<string, Scan>();
const solveCache = new Map<string, SolveResult>();
const SCAN_CACHE_LIMIT = 10;
const SOLVE_CACHE_LIMIT = 40;

type SolveResult = { link: string | null; solution: Solution | null; missing?: boolean };

function scanKey(file: string, corners: Point[] | null): string {
  const shape = corners ? corners.map((corner) => `${Math.round(corner.x)},${Math.round(corner.y)}`).join(";") : "auto";
  return `${file}|${shape}`;
}

async function loadScan(file: string, corners: Point[] | null): Promise<Scan> {
  const key = scanKey(file, corners);
  const cached = scanCache.get(key);
  if (cached) return cached;

  const result = await api<Scan>("/api/scan", { file, corners });
  scanCache.set(key, result);
  while (scanCache.size > SCAN_CACHE_LIMIT) scanCache.delete(scanCache.keys().next().value as string);
  return result;
}

function requestedQuarters(source: Scan, ids = quarterIds): Array<{ id: string; color: string }> {
  if (ids.length !== 4) return source.quarters;
  return ids.map((id) => {
    const known = QUARTERS.find((quarter) => quarter.id === id) ?? QUARTERS[0]!;
    return { id: known.id, color: known.color };
  });
}

function solveBody(
  source: Scan,
  positions: Board["robots"],
  target: Scan["targets"][number],
  solver?: string,
): Record<string, unknown> {
  return {
    board: {
      hWalls: source.board.hWalls,
      vWalls: source.board.vWalls,
      robots: positions,
    },
    quarters: requestedQuarters(source),
    target,
    ...(solver ? { solver } : {}),
  };
}

function stateKey(source: Scan, positions: Board["robots"], target: Scan["targets"][number]): string {
  return JSON.stringify({
    h: source.board.hWalls,
    v: source.board.vWalls,
    robots: positions,
    quarters: requestedQuarters(source).map((quarter) => quarter.id),
    target,
  });
}

async function solveCached(
  source: Scan,
  positions: Board["robots"],
  target: Scan["targets"][number],
  quarters?: Array<{ id: string; color: string }>,
): Promise<SolveResult> {
  const quarterList = quarters ?? requestedQuarters(source);
  const key = JSON.stringify({
    h: source.board.hWalls,
    v: source.board.vWalls,
    robots: positions,
    target,
    quarters: quarterList.map((quarter) => quarter.id),
  });
  const cached = solveCache.get(key);
  if (cached) return cached;

  const result = await api<SolveResult>("/api/solve", {
    board: {
      hWalls: source.board.hWalls,
      vWalls: source.board.vWalls,
      robots: positions,
    },
    quarters: quarterList,
    target,
  });
  solveCache.set(key, result);
  while (solveCache.size > SOLVE_CACHE_LIMIT) solveCache.delete(solveCache.keys().next().value as string);
  return result;
}

async function rescan(corners?: Point[] | null): Promise<void> {
  if (!samples.length) return;
  const token = ++loadToken;
  manualCorners = Boolean(corners?.length === 4);
  recognizedLabel.textContent = "Reading board…";
  try {
    const result = await loadScan(samples[current].file, corners ?? null);
    if (token !== loadToken) return;
    if (!corners && picker) picker.setCorners(result.corners);
    scan = result;
    picker?.setGrid(result.photoGrid ?? null);
    detectedRobots = { ...result.board.robots };
    robots = { ...result.board.robots };
    const saved = notes[samples[current].file]?.robots;
    if (saved) robots = { ...saved };
    drawPhotoMarkers();
    if (quarterIds.length !== 4) quarterIds = result.quarters.map((q) => q.id);
    quarterPicker.set(quarterIds);
    await paint();
  } catch (error) {
    recognizedLabel.textContent = `Recognition failed: ${String(error)}`;
    solving.hidden = true;
    playback.classList.remove("solving");
    boardCover.hidden = true;
    showRecovery(`Recognition failed: ${String(error)}`);
  }
}

async function paint(): Promise<void> {
  if (!scan) return;
  // An older API does not send autoCorners at all; only an explicit null means "not found".
  const lost = scan.autoCorners === null && !manualCorners;
  boardMissing.hidden = !lost;
  htmlBoardRoot.hidden = lost;
  if (lost) {
    recognizedLabel.textContent = "No board found in this photo — drag the corner handles to its edges.";
    resolveToken++;
    kevinRunning = false;
    runningBots.clear();
    botEntries.clear();
    player.setSolution(null);
    playback.hidden = true;
    credit.hidden = true;
    solving.hidden = true;
    playback.classList.remove("solving");
    boardCover.hidden = true;
    return;
  }
  playback.hidden = false;
  const board: Board = {
    hWalls: Uint16Array.from(scan.board.hWalls),
    vWalls: Uint16Array.from(scan.board.vWalls),
    robots,
  };
  const image = await warpedImage(scan.warped);
  const symbol = overrideSymbol(scan.centerSymbol);
  const quarters = boardQuarters(scan);
  htmlBoard.setRobots(image, board, symbol, quarters);
  htmlBoard.setMirrors(scan.mirrors);
  syncTarget();

  const labels = quarters.map(shortQuarter).join("·");
  const symbolLabel = !symbol
    ? "none"
    : `${
        symbol.shape === "vortex" ? "vortex" : `${symbol.color} ${SHAPE_NAME[symbol.shape]}`
      } @ (${symbol.cell.x},${symbol.cell.y})`;
  const off = Math.max(Math.abs(scan.centerOffset.x), Math.abs(scan.centerOffset.y));
  const warning = off > 0.5 ? ` · ⚠ centre block off by ${off.toFixed(1)} cells — corners likely wrong` : "";
  const missing = 5 - robotCount(board);
  const hint = missing > 0 ? ` · ${missing} robot${missing === 1 ? "" : "s"} absent — drag one in if you need it` : "";
  recognizedLabel.textContent = `${robotCount(board)}/5 robots · center: ${symbolLabel} · quarters: ${labels}${warning}${hint}`;

  await resolve();
  boardCover.hidden = true;
  hideRecovery();
  renderTray();
  warmAround();
}

const prefetchState = new Map<string, "warming" | "ready">();
let prefetchRun = 0;

function markPrefetch(element: HTMLSpanElement, offset: number): void {
  const index = current + offset;
  if (index < 0 || index >= samples.length) {
    element.className = "prefetch";
    element.title = "";
    return;
  }
  const file = samples[index].file;
  const state = prefetchState.get(scanKey(file, notes[file]?.corners ?? null));
  element.className = state === "ready" ? "prefetch ready" : state === "warming" ? "prefetch warming" : "prefetch";
  element.title = state === "ready" ? "Next photo is ready" : state === "warming" ? "Preparing the next photo…" : "";
}

function updatePrefetch(): void {
  markPrefetch(prevState, -1);
  markPrefetch(nextState, 1);
}

function warmAround(): void {
  const ahead = [1, 2, 3, 4, 5, -1]
    .map((offset) => current + offset)
    .filter((index) => index >= 0 && index < samples.length);
  updatePrefetch();
  if (!ahead.length) return;
  const run = (prefetchRun += 1);
  const start = (): void => {
    void (async () => {
      for (const index of ahead) {
        if (run !== prefetchRun) return;
        // oxlint-disable-next-line no-await-in-loop
        await warm(samples[index].file);
      }
    })();
  };
  const idle = (
    window as Window & { requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number }
  ).requestIdleCallback;
  if (idle) idle(start, { timeout: 1500 });
  else window.setTimeout(start, 400);
}

async function warm(file: string): Promise<void> {
  const corners = notes[file]?.corners ?? null;
  const key = scanKey(file, corners);
  if (prefetchState.get(key) === "ready" || prefetchState.get(key) === "warming") return;

  prefetchState.set(key, "warming");
  updatePrefetch();
  try {
    await loadImage(file);
    const cached = await loadScan(file, corners);
    await warpedImage(cached.warped);
    const saved = notes[file]?.robots;
    const positions = saved ? { ...cached.board.robots, ...saved } : cached.board.robots;
    const savedQuarters = notes[file]?.quarters ?? [];
    const target = targetFor(cached, notes[file]?.center ?? null, savedQuarters);
    if (target) await solveCached(cached, positions, target, requestedQuarters(cached, savedQuarters));
    prefetchState.set(key, "ready");
  } catch {
    prefetchState.delete(key);
  }
  updatePrefetch();
}

function currentBot(): BotOption | undefined {
  const found = bots.find((bot) => bot.id === selectedBot);
  if (found) return found;
  return selectedBot === "kevincox" ? { id: "kevincox", name: "Kevin Cox", compatible: true } : undefined;
}

function renderBotSelect(): void {
  const options = bots.length ? bots : [{ id: "kevincox", name: "Kevin Cox", compatible: true }];
  botSelect.replaceChildren();
  for (const bot of options) {
    const option = document.createElement("option");
    option.value = bot.id;
    option.textContent = bot.id === "kevincox" ? "Kevin Cox" : bot.name;
    if (bot.reason) option.title = bot.reason;
    botSelect.append(option);
  }
  if (!options.some((bot) => bot.id === selectedBot)) selectedBot = "kevincox";
  botSelect.value = selectedBot;
}

function externalIcon(): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "external");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  for (const d of ["M14 4h6v6M20 4l-8 8", "M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"]) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", d);
    svg.append(path);
  }
  return svg;
}

function externalLink(url: string, label: string, icon = false): HTMLAnchorElement {
  const link = document.createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener";
  link.append(document.createTextNode(label));
  if (icon) link.append(externalIcon());
  return link;
}

function renderCredit(bot: BotOption | undefined, entry: BotEntry | undefined): void {
  credit.replaceChildren();
  if (!entry?.solution) {
    credit.hidden = true;
    return;
  }
  if (!bot || bot.id !== "kevincox") {
    const name = bot?.name ?? selectedBot;
    credit.append(document.createTextNode("Solution found with "));
    if (bot?.url) credit.append(externalLink(bot.url, name));
    else credit.append(document.createTextNode(name));
    if (bot?.author && bot.author !== name) credit.append(document.createTextNode(` by ${bot.author}`));
    credit.append(document.createTextNode("."));
    if (entry.complete === false)
      credit.append(document.createTextNode(" The solver did not prove this answer optimal."));
    credit.hidden = false;
    return;
  }
  if (!entry.link) {
    credit.hidden = true;
    return;
  }
  credit.append(
    document.createTextNode("Solution found with the algorithm by "),
    externalLink("https://kevincox.ca/", "Kevin Cox"),
    document.createTextNode(". Check his solver "),
    externalLink(entry.link, "for this board", true),
  );
  credit.hidden = false;
}

function botStatusText(): string {
  if (!scan) return "";
  const isKevin = selectedBot === "kevincox";
  const bot = currentBot();
  if (!isKevin && bot?.compatible === false) return `Unavailable: ${bot.reason ?? "not compatible with this board"}`;
  if (isKevin ? kevinRunning : runningBots.has(selectedBot)) return "Searching…";
  const entry = botEntries.get(selectedBot);
  if (!entry) return isKevin ? "Waiting for Kevin Cox" : "";
  return describeEntry(entry);
}

function describeEntry(entry: BotEntry): string {
  if (entry.missing) return "Needs all five robots";
  if (entry.error) return `Failed: ${entry.error}`;
  if (entry.unsupported) return `Unsupported: ${entry.unsupported}`;
  if (!entry.solution) {
    return entry.depth === -1 && entry.complete === false ? "No solution within the limit" : "No solution";
  }
  const moves = entry.depth ?? entry.solution.moves ?? entry.solution.steps?.length ?? 0;
  const suffix = entry.complete === false ? " (not proven optimal)" : "";
  return `${moves} move${moves === 1 ? "" : "s"}${suffix}${entry.adapted ? " · black robot stays put" : ""}`;
}

function renderActiveSolution(): void {
  const entry = botEntries.get(selectedBot);
  player.setSolution(entry?.solution ?? null);
  const count = entry?.solution?.steps?.length ?? 0;
  stepRows.style.setProperty("--step-rows", String(Math.max(1, Math.ceil(count / 2))));
  renderCredit(currentBot(), entry);
}

function updateBotUi(): void {
  if (botSelect.value !== selectedBot && Array.from(botSelect.options).some((option) => option.value === selectedBot)) {
    botSelect.value = selectedBot;
  }
  const isKevin = selectedBot === "kevincox";
  const bot = currentBot();
  const running = isKevin ? kevinRunning : runningBots.has(selectedBot);
  const entry = botEntries.get(selectedBot);
  const canSolve = bot?.compatible !== false;
  botSolveButton.hidden = isKevin || Boolean(entry?.solution);
  botSolveButton.disabled = !canSolve || running;
  const text = botStatusText();
  botStatus.textContent = text;
  botStatus.title = text;
  solving.hidden = !running;
  playback.classList.toggle("solving", running);
  renderActiveSolution();
}

async function refreshBots(
  source: Scan,
  positions: Board["robots"],
  target: Scan["targets"][number],
  key: string,
): Promise<void> {
  if (botsKey === key && bots.length) return;
  if (botsLoadingKey === key) return;
  botsLoadingKey = key;
  const token = ++botsToken;
  try {
    const result = await api<{ bots: BotOption[] }>("/api/bots", solveBody(source, positions, target));
    if (token !== botsToken) return;
    bots = result.bots;
    botsKey = key;
    if (!bots.some((bot) => bot.id === selectedBot)) selectedBot = "kevincox";
    renderBotSelect();
    updateBotUi();
  } catch (error) {
    console.error(error);
  } finally {
    if (token === botsToken) botsLoadingKey = "";
  }
}

async function runBot(id: string): Promise<void> {
  if (!scan || id === "kevincox") return;
  const source = scan;
  const positions = robots;
  const target = targetFor(source, centerOverride);
  if (!target) return;
  const key = stateKey(source, positions, target);
  if (key !== activeBoardKey) return;
  const bot = bots.find((candidate) => candidate.id === id);
  if (bot?.compatible === false) return;
  runningBots.add(id);
  botEntries.delete(id);
  updateBotUi();
  try {
    const result = await api<BotEntry>("/api/solve", solveBody(source, positions, target, id), BOT_API_TIMEOUT);
    if (key !== activeBoardKey) return;
    botEntries.set(id, result);
  } catch (error) {
    if (key === activeBoardKey) {
      botEntries.set(id, { error: error instanceof Error ? error.message : String(error) });
    }
  } finally {
    if (key === activeBoardKey) {
      runningBots.delete(id);
      updateBotUi();
    }
  }
}

async function resolve(): Promise<void> {
  if (!scan) return;
  const source = scan;
  const positions = robots;
  const target = targetFor(source, centerOverride);
  if (!target) {
    updateBotUi();
    return;
  }
  const key = stateKey(source, positions, target);
  if (key !== activeBoardKey) {
    activeBoardKey = key;
    botEntries.clear();
    runningBots.clear();
    botsKey = "";
  }
  const token = ++resolveToken;
  kevinRunning = true;
  void refreshBots(source, positions, target, key);
  updateBotUi();
  try {
    const result = await solveCached(source, positions, target);
    if (token !== resolveToken || key !== activeBoardKey) return;
    botEntries.set("kevincox", result);
  } catch (error) {
    if (token === resolveToken && key === activeBoardKey) {
      botEntries.set("kevincox", { error: error instanceof Error ? error.message : String(error) });
    }
  } finally {
    if (token === resolveToken) {
      kevinRunning = false;
      updateBotUi();
    }
  }
}

const warpedCache = new Map<string, ImageData>();

function warpedImage(source: string): Promise<ImageData> {
  const cached = warpedCache.get(source);
  if (cached) return Promise.resolve(cached);
  return new Promise((done, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("no 2d context"));
      ctx.drawImage(image, 0, 0);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
      warpedCache.set(source, data);
      while (warpedCache.size > 10) warpedCache.delete(warpedCache.keys().next().value as string);
      done(data);
    };
    image.onerror = () => reject(new Error("warped image failed"));
    image.src = source;
  });
}

function onCornersMoved(): void {
  unverify();
  drawPhotoMarkers();
  window.clearTimeout(timer);
  timer = window.setTimeout(() => {
    if (picker) void rescan(picker.corners.map(({ x, y }) => ({ x: Math.round(x), y: Math.round(y) })));
  }, 200);
  scheduleSave();
}

async function save(): Promise<void> {
  const sample = samples[current];
  if (!sample) return;
  const verified = isVerified();
  const payload = {
    file: sample.file,
    note: notes[sample.file]?.note ?? "",
    verified,
    corners: picker ? picker.corners.map(({ x, y }) => ({ x: Math.round(x), y: Math.round(y) })) : null,
    autoCorners: scan?.autoCorners ?? null,
    robots: verified ? { ...robots } : detectedRobots && !sameRobots(robots, detectedRobots) ? { ...robots } : null,
    center: verified ? (centerOverride ?? choiceOf(scan?.centerSymbol)) : centerOverride,
    quarters: verified
      ? [...quarterIds]
      : scan && quarterIds.length === 4 && !sameQuarters(quarterIds, scan)
        ? [...quarterIds]
        : null,
    walls: verified && scan ? { hWalls: [...scan.board.hWalls], vWalls: [...scan.board.vWalls] } : null,
    detected: {
      corners: scan ? scan.corners.map(({ x, y }) => ({ x: Math.round(x), y: Math.round(y) })) : null,
      robots: detectedRobots,
    },
  };
  saveStatus.textContent = "Saving…";
  try {
    await api<{ saved: string }>("/api/notes", { file: sample.file, entry: payload });
    notes[sample.file] = { ...payload, updatedAt: new Date().toISOString() };
    dirty = false;
    saveStatus.textContent = "Saved";
  } catch (error) {
    saveStatus.textContent = `Save failed: ${String(error)}`;
  }
}

let recoverTimer: number | undefined;

function showRecovery(message: string, skip = true): void {
  window.clearTimeout(recoverTimer);
  recoverText.textContent = message;
  recoverSkip.hidden = !skip;
  recoverBar.hidden = false;
}

function hideRecovery(): void {
  window.clearTimeout(recoverTimer);
  recoverBar.hidden = true;
}

recoverReload.addEventListener("click", () => location.reload());
recoverSkip.addEventListener("click", () => {
  hideRecovery();
  if (samples.length > 1) {
    samples.splice(current, 1);
    show(Math.min(current, samples.length - 1));
  } else {
    showRecovery("No photos left in this list.", false);
  }
});

window.addEventListener("unhandledrejection", (event) => {
  showRecovery(`Unexpected error: ${String(event.reason)}`, false);
});
window.addEventListener("error", (event) => {
  showRecovery(`Unexpected error: ${event.message}`, false);
});

let centerOverride: CenterOverride | null = null;

const SYMBOL_SHAPE: Record<TargetShape | "vortex", CenterSymbol["shape"]> = {
  circle: "moon",
  triangle: "triangle",
  square: "planet",
  hex: "star",
  vortex: "vortex",
};

const SHAPE_NAME: Record<CenterSymbol["shape"], TargetShape | "vortex"> = {
  planet: "square",
  triangle: "triangle",
  moon: "circle",
  star: "hex",
  vortex: "vortex",
};

function shortQuarter(quarter: Pick<Quarter, "id">): string {
  return quarter.id.replace(/^([a-z])[a-z]*-/, (_match, initial: string) => initial.toUpperCase());
}

function sameQuarters(ids: string[], source: Scan): boolean {
  return ids.length === source.quarters.length && ids.every((id, slot) => id === source.quarters[slot]?.id);
}

function boardQuarters(source: Scan): Quarter[] {
  const wanted = quarterIds.length === 4 ? quarterIds : source.quarters.map((q) => q.id);
  return wanted.map((id) => QUARTERS.find((q) => q.id === id) ?? QUARTERS[0]!);
}

function choiceOf(symbol: CenterSymbol | null | undefined): SymbolChoice | null {
  if (!symbol) return null;
  return symbol.color === "vortex"
    ? { colour: "any", shape: "vortex" }
    : { colour: symbol.color, shape: SHAPE_NAME[symbol.shape] };
}

function targetFor(source: Scan, override: CenterOverride | null, ids = quarterIds): BoardTarget | undefined {
  const changed = ids.length === 4 && !ids.every((id, slot) => id === source.quarters[slot]?.id);
  if (!override && !changed) return source.targets[source.chosen] ?? source.targets[0];
  const quarters = boardQuarters(source);
  const targets = changed ? boardTargets(quarters) : source.targets;
  const want = override ?? choiceOf(source.centerSymbol);
  if (!want) return targets[0];
  const found = locateTarget(quarters, want.colour, want.shape);
  if (!found) return undefined;
  return targets.find((t) => t.cell.x === found.cell.x && t.cell.y === found.cell.y) ?? found;
}

function overrideSymbol(base: CenterSymbol | null): CenterSymbol | null {
  if (!centerOverride) return base;
  return {
    color: centerOverride.colour === "any" ? "vortex" : centerOverride.colour,
    shape: SYMBOL_SHAPE[centerOverride.shape],
    cell: base?.cell ?? { x: 7, y: 7 },
  };
}

function chooseSymbol(next: SymbolChoice): void {
  centerOverride = next;
  unverify();
  void paint();
  scheduleSave();
}

async function go(step: number): Promise<void> {
  if (dirty) await save();
  if (current + step >= 0 && current + step < samples.length) show(current + step);
}

async function goTo(index: number): Promise<void> {
  if (dirty) await save();
  if (index >= 0 && index < samples.length) show(index);
}

function scheduleSave(): void {
  dirty = true;
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => void save(), 150);
}

function sameRobots(a: Board["robots"], b: Board["robots"]): boolean {
  return (Object.keys(a) as RobotColor[]).every((colour) => {
    const left = a[colour];
    const right = b[colour];
    if (!left || !right) return left === right;
    return left.x === right.x && left.y === right.y;
  });
}

function isVerified(): boolean {
  return verifiedButton.getAttribute("aria-pressed") === "true";
}

function setVerified(value: boolean): void {
  verifiedButton.setAttribute("aria-pressed", String(value));
}

function unverify(): void {
  setVerified(false);
}

function uploadedName(blob: Blob): string {
  const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
  const type = blob.type.includes("png") ? "png" : "jpg";
  return `upload-${stamp}-${Math.random().toString(36).slice(2, 6)}.${type}`;
}

async function addImage(blob: Blob): Promise<void> {
  if (!blob.size) {
    saveStatus.textContent = "Empty image";
    return;
  }
  const file = uploadedName(blob);
  saveStatus.textContent = "Uploading…";
  try {
    const response = await fetch(`/api/upload?name=${encodeURIComponent(file)}`, { method: "POST", body: blob });
    if (!response.ok) throw new Error(await response.text());
  } catch (error) {
    saveStatus.textContent = "Upload failed";
    console.error(error);
    return;
  }
  samples = [{ file, created: new Date().toISOString() }, ...samples];
  warpedCache.clear();
  show(0);
}

function firstImage(fileList: FileList | null): Blob | null {
  const files = Array.from(fileList ?? []);
  return (
    files.find((file) => file.type.startsWith("image/")) ??
    files.find((file) => /\.(jpe?g|png|heic|heif|webp)$/i.test(file.name)) ??
    files[0] ??
    null
  );
}

let cameraStream: MediaStream | null = null;

function stopCamera(): void {
  for (const track of cameraStream?.getTracks() ?? []) track.stop();
  cameraStream = null;
  cameraVideo.srcObject = null;
  if (cameraDialog.open) cameraDialog.close();
}

fileInput.addEventListener("change", () => {
  const blob = firstImage(fileInput.files);
  fileInput.value = "";
  if (blob) void addImage(blob);
});

pickLinkButton.addEventListener("click", () => {
  const url = window.prompt("Image URL");
  if (!url) return;
  saveStatus.textContent = "Fetching…";
  void fetch(url)
    .then((response) => {
      if (!response.ok) throw new Error(response.statusText);
      return response.blob();
    })
    .then((blob) => addImage(blob))
    .catch((error: Error) => {
      saveStatus.textContent = "Link failed";
      console.error(error);
    });
});

// Ask for Ctrl+V rather than reading the clipboard: the browser shows a permission prompt for
// read(), and the paste event needs none.
pickPasteButton.addEventListener("click", () => {
  saveStatus.textContent = "Press Ctrl+V to paste";
});

document.addEventListener("paste", (event) => {
  const blob = firstImage(event.clipboardData?.files ?? null);
  if (!blob) return;
  event.preventDefault();
  void addImage(blob);
});

pickCameraButton.addEventListener("click", () => {
  void navigator.mediaDevices
    .getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 4000 } } })
    .then(async (stream) => {
      cameraStream = stream;
      cameraVideo.srcObject = stream;
      await cameraVideo.play();
      cameraDialog.showModal();
    })
    .catch((error: Error) => {
      saveStatus.textContent = "No camera";
      console.error(error);
    });
});

cameraCancel.addEventListener("click", () => stopCamera());
cameraShot.addEventListener("click", () => {
  const width = cameraVideo.videoWidth;
  const height = cameraVideo.videoHeight;
  if (!width || !height) return;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")?.drawImage(cameraVideo, 0, 0, width, height);
  canvas.toBlob(
    (blob) => {
      if (blob) void addImage(blob);
    },
    "image/jpeg",
    0.92,
  );
  stopCamera();
});

const ROBOT_LABELS: Record<RobotColor, string> = {
  red: "red",
  yellow: "yellow",
  green: "green",
  blue: "blue",
  black: "black",
};

let armedColour: RobotColor | null = null;

function commitRobots(): void {
  unverify();
  void resolve();
  scheduleSave();
}

function dropRobot(colour: RobotColor, event: PointerEvent): void {
  const cell = htmlBoard.cellFromClient(event.clientX, event.clientY);
  if (!cell || isCellTaken(robots, colour, cell)) return;
  placeRobot(colour, cell);
}

function drawPhotoMarkers(): void {
  if (!picker) return;
  picker.setMarkers(photoMarkers(picker.corners, robots, scan?.photoGrid ?? null));
}

function placeRobot(colour: RobotColor, cell: Cell): void {
  armedColour = null;
  robots = { ...robots, [colour]: cell };
  htmlBoard.setRobotsOnly(robots);
  drawPhotoMarkers();
  renderTray();
  commitRobots();
}

function removeRobot(colour: RobotColor): void {
  armedColour = null;
  robots = { ...robots, [colour]: null };
  htmlBoard.setRobotsOnly(robots);
  drawPhotoMarkers();
  renderTray();
  commitRobots();
}

function renderTray(): void {
  robotTray.textContent = "";
  for (const colour of ["black", "red", "green", "yellow", "blue"] as RobotColor[]) {
    const placed = robots[colour] !== null;
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = `robot-chip ${placed ? "placed" : "missing"}`;
    if (armedColour === colour) chip.classList.add("armed");
    chip.title = placed
      ? "Click to flash it on the board, right-click to remove"
      : "Drag onto the board, or click then click a cell";

    const dot = document.createElement("span");
    dot.className = "dot";
    dot.style.background = ROBOT_COLORS_CSS[colour];
    chip.append(dot, document.createTextNode(ROBOT_LABELS[colour]));

    chip.addEventListener("click", () => {
      if (placed) {
        htmlBoard.highlight(colour);
        return;
      }
      armedColour = armedColour === colour ? null : colour;
      renderTray();
    });

    chip.addEventListener("contextmenu", (event) => {
      if (!placed) return;
      event.preventDefault();
      removeRobot(colour);
    });

    chip.addEventListener("pointerdown", (event) => {
      if (placed || event.button !== 0) return;
      try {
        chip.setPointerCapture(event.pointerId);
      } catch {
        // Synthetic events have no capture handle; the drag still works.
      }
      const move = (moveEvent: PointerEvent): void => {
        if (htmlBoard.cellFromClient(moveEvent.clientX, moveEvent.clientY)) chip.classList.add("armed");
        else chip.classList.remove("armed");
      };
      const up = (upEvent: PointerEvent): void => {
        chip.removeEventListener("pointermove", move);
        chip.removeEventListener("pointerup", up);
        dropRobot(colour, upEvent);
      };
      chip.addEventListener("pointermove", move);
      chip.addEventListener("pointerup", up);
    });

    robotTray.append(chip);
  }
}

htmlBoardRoot.addEventListener("click", (event) => {
  if (!armedColour) return;
  const colour = armedColour;
  armedColour = null;
  dropRobot(colour, event);
});

function syncTarget(): void {
  if (!scan) return;
  const marks = (
    quarterIds.length === 4 && !sameQuarters(quarterIds, scan) ? boardTargets(boardQuarters(scan)) : scan.targets
  ).map((target) => ({
    ...target,
    shape: target.label === "vortex" ? "vortex" : target.label.split(" ")[1],
  }));
  const target = targetFor(scan, centerOverride);
  htmlBoard.setTargets(marks, true);
  htmlBoard.setTarget(target?.cell ?? null, target?.colour ?? "any");
}

function setRemoveConfirm(armed: boolean): void {
  removeConfirm.parentElement?.classList.toggle("armed", armed);
}

async function deleteCurrent(): Promise<void> {
  const sample = samples[current];
  if (!sample) return;
  setRemoveConfirm(false);
  window.clearTimeout(saveTimer);
  dirty = false;
  saveStatus.textContent = "Deleting…";
  try {
    await api<{ removed: boolean }>("/api/sample/delete", { file: sample.file });
  } catch (error) {
    saveStatus.textContent = `Delete failed: ${String(error)}`;
    return;
  }
  samples.splice(current, 1);
  delete notes[sample.file];
  if (!samples.length) {
    showEmpty();
    return;
  }
  show(Math.min(current, samples.length - 1));
  saveStatus.textContent = "Deleted";
}

function showEmpty(): void {
  picker?.destroy();
  picker = null;
  scan = null;
  nameLabel.textContent = "No examples left";
  recognizedLabel.textContent = "Upload or paste a photo to start again.";
  counter.textContent = "0 / 0";
  firstButton.disabled = true;
  prevButton.disabled = true;
  nextButton.disabled = true;
  lastButton.disabled = true;
  htmlBoardRoot.hidden = true;
  pickerCanvas.hidden = true;
  player.setSolution(null);
  playback.hidden = true;
  credit.hidden = true;
  solving.hidden = true;
  playback.classList.remove("solving");
  kevinRunning = false;
  runningBots.clear();
  botEntries.clear();
  resolveToken++;
  boardCover.hidden = true;
  boardMissing.hidden = true;
  saveStatus.textContent = "Deleted";
}

function insetCorners(width: number, height: number): Point[] {
  const inset = 0.06;
  return [
    { x: width * inset, y: height * inset },
    { x: width * (1 - inset), y: height * inset },
    { x: width * (1 - inset), y: height * (1 - inset) },
    { x: width * inset, y: height * (1 - inset) },
  ];
}

removeButton.addEventListener("click", () => setRemoveConfirm(true));
removeNo.addEventListener("click", () => setRemoveConfirm(false));
removeYes.addEventListener("click", () => void deleteCurrent());

verifiedButton.addEventListener("click", () => {
  setVerified(!isVerified());
  scheduleSave();
});

botSelect.addEventListener("change", () => {
  selectedBot = botSelect.value || "kevincox";
  updateBotUi();
});

botSolveButton.addEventListener("click", () => {
  void runBot(selectedBot);
});
const showPhotoPref = useLocalStorage("show-photo", () => !window.matchMedia("(max-width: 900px)").matches);
const coordsPref = useLocalStorage("coords", false);
const gridPref = useLocalStorage("grid", false);
useCheckbox(showPhoto, showPhotoPref);
useCheckbox(coordsInput, coordsPref);
useCheckbox(gridInput, gridPref);
htmlBoard.setShowPhoto(showPhotoPref.get());
htmlBoard.setShowCoords(coordsPref.get());
showPhotoPref.subscribe((value) => htmlBoard.setShowPhoto(value));
coordsPref.subscribe((value) => htmlBoard.setShowCoords(value));
gridPref.subscribe((value) => picker?.setShowGrid(value));
firstButton.addEventListener("click", () => void goTo(0));
prevButton.addEventListener("click", () => void go(-1));
nextButton.addEventListener("click", () => void go(1));
lastButton.addEventListener("click", () => void goTo(samples.length - 1));

window.addEventListener("keydown", (event) => {
  const target = event.target;
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement) return;
  if (event.key === "ArrowRight") void go(1);
  if (event.key === "ArrowLeft") void go(-1);
});

void boot();
