import type { TargetColor } from "../solver/boardState";
import type { TargetShape } from "../cv/quarterTargets";
import { symbolDataUrl } from "../../board/index.js";

export type SymbolChoice = { colour: TargetColor | "any"; shape: TargetShape | "vortex" };

const COLOURS: Array<{ key: TargetColor; css: string }> = [
  { key: "red", css: "#ef4444" },
  { key: "yellow", css: "#eab308" },
  { key: "green", css: "#22c55e" },
  { key: "blue", css: "#3b82f6" },
];

const SHAPES: TargetShape[] = ["circle", "triangle", "square", "hex"];
const VIEWPORT_MARGIN = 8;
const BOARD_FRACTION = 0.8;
const PICKER_SIZES = [
  ["--picker-tile", 34],
  ["--picker-gap", 6],
  ["--picker-pad", 10],
  ["--picker-radius", 12],
  ["--picker-title", 12],
  ["--picker-title-gap", 8],
  ["--picker-option-radius", 8],
  ["--picker-font", 14],
  ["--picker-icon", 22],
] as const;

let popup: HTMLDivElement | null = null;
let anchor: Element | null = null;
let choose: ((choice: SymbolChoice) => void) | null = null;
let ignoreTrailingClick = false;

/** Floating grid of centre symbols, opened over whatever the board is showing. */
export function openSymbolPicker(target: Element, onChoose: (choice: SymbolChoice) => void): void {
  choose = onChoose;
  anchor = target;
  const panel = ensurePopup();
  panel.hidden = false;
  // The tap that opens the picker can still deliver its click to the symbol that appears under it.
  ignoreTrailingClick = true;
  place(panel);
}

function sizeToBoard(panel: HTMLDivElement): void {
  for (const [name] of PICKER_SIZES) panel.style.removeProperty(name);
  const board = anchor?.closest<HTMLElement>(".html-board");
  if (!board || window.matchMedia("(pointer: coarse)").matches) return;
  const naturalWidth = panel.offsetWidth || 1;
  const naturalHeight = panel.offsetHeight || 1;
  const height = Math.min(
    window.innerHeight - VIEWPORT_MARGIN * 2,
    board.getBoundingClientRect().height * BOARD_FRACTION,
  );
  const width = Math.min(window.innerWidth - VIEWPORT_MARGIN * 2, (height * naturalWidth) / naturalHeight);
  const scale = Math.max(1, Math.min(height / naturalHeight, width / naturalWidth));
  if (scale <= 1) return;
  for (const [name, value] of PICKER_SIZES) panel.style.setProperty(name, `${value * scale}px`);
}

function place(panel: HTMLDivElement): void {
  if (!anchor) return;
  sizeToBoard(panel);
  const rect = anchor.getBoundingClientRect();
  const width = panel.offsetWidth;
  const height = panel.offsetHeight;
  const left = clamp(rect.left + rect.width / 2 - width / 2, window.innerWidth - width - VIEWPORT_MARGIN);
  const top = clamp(rect.top + rect.height / 2 - height / 2, window.innerHeight - height - VIEWPORT_MARGIN);
  panel.style.left = `${Math.round(left)}px`;
  panel.style.top = `${Math.round(top)}px`;
}

function clamp(value: number, max: number): number {
  return Math.min(Math.max(value, VIEWPORT_MARGIN), Math.max(max, VIEWPORT_MARGIN));
}

function pick(choice: SymbolChoice): void {
  if (popup) popup.hidden = true;
  choose?.(choice);
}

function option(src: string, label: string): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "symbol-option";
  button.setAttribute("aria-label", label);
  const image = document.createElement("img");
  image.src = src;
  image.alt = "";
  button.append(image);
  return button;
}

function ensurePopup(): HTMLDivElement {
  if (popup) return popup;
  const panel = document.createElement("div");
  panel.className = "symbol-popup";
  panel.hidden = true;
  const title = document.createElement("p");
  title.className = "symbol-popup-title";
  title.textContent = "Centre symbol";
  const grid = document.createElement("div");
  grid.className = "symbol-grid";
  for (const colour of COLOURS) {
    for (const shape of SHAPES) {
      const button = option(symbolDataUrl(shape, colour.css, 0, false), `${colour.key} ${shape}`);
      button.dataset.colour = colour.key;
      button.dataset.shape = shape;
      button.addEventListener("click", () => pick({ colour: colour.key, shape }));
      grid.append(button);
    }
  }
  const vortex = option(symbolDataUrl("vortex", "#e2e8f0", 0, false), "vortex");
  vortex.dataset.shape = "vortex";
  vortex.append("vortex");
  vortex.addEventListener("click", () => pick({ colour: "any", shape: "vortex" }));
  grid.append(vortex);
  panel.append(title, grid);
  document.body.append(panel);
  document.addEventListener(
    "click",
    (event) => {
      if (!ignoreTrailingClick) return;
      ignoreTrailingClick = false;
      event.stopPropagation();
      event.preventDefault();
    },
    true,
  );
  document.addEventListener(
    "pointerdown",
    () => {
      ignoreTrailingClick = false;
    },
    true,
  );
  document.addEventListener("pointerdown", (event) => {
    if (panel.hidden) return;
    if (!panel.contains(event.target as Node)) panel.hidden = true;
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") panel.hidden = true;
  });
  window.addEventListener("resize", () => {
    if (!panel.hidden) place(panel);
  });
  popup = panel;
  return panel;
}
