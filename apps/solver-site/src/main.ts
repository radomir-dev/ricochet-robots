import type { SolveRequest, SolveResponse } from "ricochet-robots-solver/protocol";
import { parsePuzzle, type Puzzle } from "ricochet-robots-core";
import "ricochet-robots-board/board.css";
import "ricochet-robots-board/player.css";
import {
  SolutionPlayer,
  boardOf,
  mountBoard,
  stepsOf,
  type HtmlBoard,
} from "ricochet-robots-board";
import twoMoves from "../../../packages/bench/corpus/two-moves.json";
import mirrorBounce from "../../../packages/bench/corpus/mirror-bounce.json";
import openEast from "../../../packages/bench/corpus/open-east.json";
import openNorth from "../../../packages/bench/corpus/open-north.json";
import mirrorPairEast from "../../../packages/bench/corpus/hard/mirror-pair-east.json";
import openEastQuad from "../../../packages/bench/corpus/quad/open-east-quad.json";

const boards = [openEast, openEastQuad, openNorth, mirrorPairEast, twoMoves, mirrorBounce];

const select = document.querySelector<HTMLSelectElement>("#board")!;
const puzzleBox = document.querySelector<HTMLTextAreaElement>("#puzzle")!;
const solveButton = document.querySelector<HTMLButtonElement>("#solve")!;
const status = document.querySelector<HTMLParagraphElement>("#status")!;
const result = document.querySelector<HTMLElement>("#result")!;
const boardHost = document.querySelector<HTMLElement>("#board-host")!;
const playerHost = document.querySelector<HTMLElement>("#player")!;

let view: HtmlBoard | null = null;
let player: SolutionPlayer | null = null;

for (const board of boards) select.add(new Option(`${board.id} — ${board.expected} moves`, board.id));
select.addEventListener("change", () => show(boards.find((board) => board.id === select.value) ?? boards[0]));
show(boards[0]);

solveButton.addEventListener("click", async () => {
  solveButton.disabled = true;
  status.textContent = "solving in a worker…";
  result.replaceChildren();
  try {
    const started = performance.now();
    const puzzle = parsePuzzle(JSON.parse(puzzleBox.value) as unknown);
    const response = await ask({ type: "solve", puzzle });
    const wall = Math.round(performance.now() - started);
    if (!response.ok) throw new Error(response.error);
    render(puzzle, response.answer, wall);
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : String(error);
  } finally {
    solveButton.disabled = false;
  }
});

const worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
const waiting = new Map<string, (response: SolveResponse) => void>();
let nextId = 0;

worker.onmessage = (event: MessageEvent<SolveResponse>) => {
  const resolve = event.data.id === undefined ? undefined : waiting.get(event.data.id);
  if (!resolve) return;
  waiting.delete(event.data.id!);
  resolve(event.data);
};

function ask(request: Omit<SolveRequest, "id">): Promise<SolveResponse> {
  const id = String(++nextId);
  return new Promise((resolve) => {
    waiting.set(id, resolve);
    worker.postMessage({ ...request, id });
  });
}

function show(board: (typeof boards)[number]) {
  puzzleBox.value = JSON.stringify(board, null, 2);
  status.textContent = "ready";
  result.replaceChildren();
  clearBoard();
  preview(parsePuzzle(board));
}

/** The board is drawn as soon as a puzzle is picked, before anything is solved. */
function preview(puzzle: Puzzle): void {
  if (puzzle.width !== 16 || puzzle.height !== 16) return;
  view = mountBoard(boardHost, puzzle);
}

function clearBoard(): void {
  view?.destroy();
  view = null;
  player = null;
  boardHost.replaceChildren();
  playerHost.hidden = true;
}

function render(puzzle: Puzzle, answer: Extract<SolveResponse, { ok: true }>["answer"], wall: number) {
  const { solver, depth, moves, verdict, complete } = answer;
  status.textContent = `${verdict.legal ? "legal" : "not legal"}${verdict.reason ? ` — ${verdict.reason}` : ""}`;

  const rows: Array<[string, string]> = [
    ["engine", `${solver.name} ${solver.version}`],
    ["author", `${solver.author} · ${solver.licence}`],
    ["depth", depth < 0 ? "—" : `${depth} moves${complete ? ", proven optimal" : ", a bound"}`],
    ["time", `${Math.round(answer.timeMs ?? 0)} ms in the worker, ${wall} ms on the page`],
  ];
  result.append(table(rows));

  if (moves?.length && (puzzle.width !== 16 || puzzle.height !== 16)) {
    const note = document.createElement("p");
    note.className = "credit";
    note.textContent = `this board is ${puzzle.width} by ${puzzle.height}; the board is drawn at 16 by 16, so only the answer is shown`;
    result.append(note);
  }
  if (moves?.length && puzzle.width === 16 && puzzle.height === 16) {
    if (!view) preview(puzzle);
    player ??= new SolutionPlayer(playerHost, view!, () => boardOf(puzzle).robots);
    playerHost.hidden = false;
    player.setSolution({ moves: moves.length, steps: stepsOf(puzzle, moves) });
  }

  result.append(credit(solver.url));
}

function table(rows: Array<[string, string]>): HTMLTableElement {
  const element = document.createElement("table");
  for (const [key, value] of rows) {
    const row = element.insertRow();
    row.insertCell().textContent = key;
    row.insertCell().textContent = value;
  }
  return element;
}

function credit(url: string): HTMLParagraphElement {
  const text = document.createElement("p");
  text.className = "credit";
  text.innerHTML = `engine credit: <a href="${url}" target="_blank" rel="noopener">${url.replace(/^https:\/\/github\.com\//, "")}</a>`;
  return text;
}

document.querySelector<HTMLAnchorElement>("#source")!.href = `https://github.com/${__REPO__}`;
document.querySelector<HTMLAnchorElement>(".mark.version")!.href =
  `https://github.com/${__REPO__}/releases/tag/v${__VERSION__}`;
document.querySelector<HTMLAnchorElement>(".mark.version")!.textContent = `v${__VERSION__}`;
