import "./styles.css";
import "./centres.css";
import { symbolDataUrl, ROBOT_COLORS_CSS } from "../board/index.js";
import type { CenterSymbol } from "./cv/centerSymbol";
import type { Point } from "./cv/homography";
import type { TargetShape } from "./cv/quarterTargets";
import type { RobotColor } from "./solver/boardState";
import { openSymbolPicker, type SymbolChoice } from "./ui/symbolPicker";

interface Sample {
  file: string;
}

interface Note {
  remove?: boolean;
  corners?: Point[] | null;
  center?: SymbolChoice | null;
  [key: string]: unknown;
}

interface Scan {
  warped: string;
  grid: { xs: number[]; ys: number[] };
  centerSymbol: CenterSymbol | null;
}

const SHAPE_NAME: Record<CenterSymbol["shape"], TargetShape | "vortex"> = {
  planet: "square",
  triangle: "triangle",
  moon: "circle",
  star: "hex",
  vortex: "vortex",
};
const CONCURRENCY = 3;

const rows = document.querySelector<HTMLOListElement>("#rows")!;
const progress = document.querySelector<HTMLSpanElement>("#progress")!;
let notes: Record<string, Note> = {};

async function api<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(
    path,
    body === undefined
      ? {}
      : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) },
  );
  if (!response.ok) throw new Error(await response.text());
  return response.json() as Promise<T>;
}

function choiceOf(symbol: CenterSymbol | null): SymbolChoice | null {
  if (!symbol) return null;
  return symbol.color === "vortex"
    ? { colour: "any", shape: "vortex" }
    : { colour: symbol.color, shape: SHAPE_NAME[symbol.shape] as TargetShape };
}

function symbolImage(choice: SymbolChoice | null): HTMLElement {
  if (!choice) return Object.assign(document.createElement("span"), { textContent: "none" });
  const image = document.createElement("img");
  image.alt = `${choice.colour} ${choice.shape}`;
  image.src = symbolDataUrl(choice.shape, ROBOT_COLORS_CSS[choice.colour as RobotColor] ?? "#e2e8f0", 0, false);
  return image;
}

function cropCentre(scan: Scan, image: HTMLImageElement, canvas: HTMLCanvasElement): void {
  const { xs, ys } = scan.grid;
  const [x0, x1] = xs.length > 10 ? [xs[6]!, xs[10]!] : [(image.naturalWidth * 6) / 16, (image.naturalWidth * 10) / 16];
  const [y0, y1] =
    ys.length > 10 ? [ys[6]!, ys[10]!] : [(image.naturalHeight * 6) / 16, (image.naturalHeight * 10) / 16];
  canvas.width = 240;
  canvas.height = 240;
  canvas.getContext("2d")?.drawImage(image, x0, y0, x1 - x0, y1 - y0, 0, 0, 240, 240);
}

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((done, fail) => {
    const image = new Image();
    image.onload = () => done(image);
    image.onerror = () => fail(new Error("image failed"));
    image.src = source;
  });
}

async function saveChoice(file: string, choice: SymbolChoice): Promise<void> {
  const entry = { ...notes[file], file, center: choice };
  await api("/api/notes", { file, entry });
  notes[file] = entry;
}

function buildRow(file: string): { item: HTMLLIElement; fill: (scan: Scan) => Promise<void> } {
  const item = document.createElement("li");
  item.className = "centre-row";
  const canvas = document.createElement("canvas");
  const name = Object.assign(document.createElement("span"), { className: "hint", textContent: file });
  const symbol = document.createElement("button");
  symbol.type = "button";
  symbol.className = "centre-symbol";
  symbol.title = "Change the centre symbol";
  item.append(canvas, symbol, name);

  const show = (choice: SymbolChoice | null): void => symbol.replaceChildren(symbolImage(choice));
  symbol.addEventListener("click", () =>
    openSymbolPicker(symbol, (choice) => {
      show(choice);
      void saveChoice(file, choice);
    }),
  );
  return {
    item,
    fill: async (scan) => {
      cropCentre(scan, await loadImage(scan.warped), canvas);
      show(notes[file]?.center ?? choiceOf(scan.centerSymbol));
    },
  };
}

async function run(files: string[]): Promise<void> {
  const built = files.map((file) => ({ file, ...buildRow(file) }));
  rows.append(...built.map((row) => row.item));
  let done = 0;
  let next = 0;
  const worker = async (): Promise<void> => {
    for (let row = built[next++]; row; row = built[next++]) {
      try {
        // oxlint-disable-next-line no-await-in-loop
        await row.fill(await api<Scan>("/api/scan", { file: row.file, corners: notes[row.file]?.corners ?? null }));
      } catch {
        row.item.classList.add("failed");
      }
      done += 1;
      progress.textContent = `${done} / ${built.length}`;
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
}

async function boot(): Promise<void> {
  const [samples, saved] = await Promise.all([api<Sample[]>("/api/samples"), api<Record<string, Note>>("/api/notes")]);
  notes = saved;
  await run(samples.map(({ file }) => file).filter((file) => !notes[file]?.remove));
}

void boot();
