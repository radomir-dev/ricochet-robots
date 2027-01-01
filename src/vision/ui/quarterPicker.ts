import { QUARTERS, quarterEdgesInSlot, rotateCell, type QuadrantSlot, type Quarter } from "../cv/quarters";
import { QUARTER_TARGETS } from "../cv/quarterTargets";

const SVG = "http://www.w3.org/2000/svg";
const COLOURS: Record<string, string> = { red: "#ef4444", yellow: "#eab308", green: "#22c55e", blue: "#3b82f6" };
const GRID_SLOTS: QuadrantSlot[] = [0, 1, 3, 2]; // reading order of the board: TL TR / BL BR
const SLOT_NAMES = ["top left", "top right", "bottom right", "bottom left"];
const MARGIN = 8;

function svg<K extends keyof SVGElementTagNameMap>(
  name: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const element = document.createElementNS(SVG, name);
  for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, String(value));
  return element;
}

/** A quarter drawn as it sits on the board in `slot`: tinted, with its walls and printed symbols. */
function miniQuarter(quarter: Quarter, slot: QuadrantSlot): SVGSVGElement {
  const originX = slot === 1 || slot === 2 ? 8 : 0;
  const originY = slot === 2 || slot === 3 ? 8 : 0;
  const root = svg("svg", { viewBox: "-0.15 -0.15 8.3 8.3", "aria-hidden": "true" });
  root.append(svg("rect", { x: 0, y: 0, width: 8, height: 8, fill: COLOURS[quarter.color], "fill-opacity": 0.16 }));

  const edges = quarterEdgesInSlot(quarter, slot);
  const wall = { stroke: "#e2e8f0", "stroke-width": 0.22, "stroke-linecap": "round" };
  for (const [x, y] of edges.h) {
    if (x >= originX && x < originX + 8 && y >= originY && y <= originY + 8) {
      root.append(svg("line", { x1: x - originX, y1: y - originY, x2: x - originX + 1, y2: y - originY, ...wall }));
    }
  }
  for (const [x, y] of edges.v) {
    if (x >= originX && x <= originX + 8 && y >= originY && y < originY + 8) {
      root.append(svg("line", { x1: x - originX, y1: y - originY, x2: x - originX, y2: y - originY + 1, ...wall }));
    }
  }

  const symbols = QUARTER_TARGETS[quarter.id];
  for (const target of symbols?.targets ?? []) {
    const at = rotateCell(target.x, target.y, slot);
    root.append(
      svg("circle", { cx: at.x - originX + 0.5, cy: at.y - originY + 0.5, r: 0.34, fill: COLOURS[target.colour] }),
    );
  }
  if (symbols?.vortex) {
    const at = rotateCell(symbols.vortex.x, symbols.vortex.y, slot);
    root.append(
      svg("circle", {
        cx: at.x - originX + 0.5,
        cy: at.y - originY + 0.5,
        r: 0.34,
        fill: "none",
        stroke: "#c084fc",
        "stroke-width": 0.16,
      }),
    );
  }
  root.append(
    svg("rect", {
      x: 0,
      y: 0,
      width: 8,
      height: 8,
      fill: "none",
      stroke: COLOURS[quarter.color],
      "stroke-width": 0.16,
    }),
  );
  return root;
}

function tile(quarter: Quarter, slot: QuadrantSlot, className: string): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = className;
  button.setAttribute("aria-label", `${quarter.id} (${SLOT_NAMES[slot]})`);
  const label = document.createElement("span");
  label.textContent = quarter.id;
  button.append(miniQuarter(quarter, slot), label);
  return button;
}

export interface QuarterPicker {
  set(ids: readonly string[]): void;
}

/** Four tiles laid out like the board; tapping one opens every quarter drawn in that slot's rotation. */
export function createQuarterPicker(root: HTMLElement, onChange: (ids: string[]) => void): QuarterPicker {
  let ids: string[] = [];
  let open: QuadrantSlot | null = null;
  const board = document.createElement("div");
  board.className = "quarter-board";
  const popup = document.createElement("div");
  popup.className = "quarter-popup";
  popup.hidden = true;
  root.append(board, popup);

  function close(): void {
    open = null;
    popup.hidden = true;
  }

  function choose(slot: QuadrantSlot, id: string): void {
    ids = ids.map((current, index) => (index === slot ? id : current));
    close();
    render();
    onChange([...ids]);
  }

  function place(anchor: HTMLElement): void {
    const rect = anchor.getBoundingClientRect();
    const left = Math.min(
      Math.max(rect.left, MARGIN),
      Math.max(window.innerWidth - popup.offsetWidth - MARGIN, MARGIN),
    );
    const below = rect.bottom + 6;
    const top =
      below + popup.offsetHeight + MARGIN > window.innerHeight
        ? Math.max(rect.top - popup.offsetHeight - 6, MARGIN)
        : below;
    popup.style.left = `${Math.round(left)}px`;
    popup.style.top = `${Math.round(top)}px`;
  }

  function show(slot: QuadrantSlot, anchor: HTMLElement): void {
    open = slot;
    popup.replaceChildren();
    for (const quarter of QUARTERS) {
      const option = tile(quarter, slot, "quarter-option");
      option.classList.toggle("current", quarter.id === ids[slot]);
      option.addEventListener("click", () => choose(slot, quarter.id));
      popup.append(option);
    }
    popup.hidden = false;
    place(anchor);
  }

  function render(): void {
    board.replaceChildren();
    for (const slot of GRID_SLOTS) {
      const quarter = QUARTERS.find((one) => one.id === ids[slot]);
      if (!quarter) continue;
      const button = tile(quarter, slot, "quarter-slot");
      button.classList.toggle("open", open === slot);
      button.addEventListener("click", () => (open === slot ? close() : show(slot, button)));
      board.append(button);
    }
  }

  document.addEventListener("pointerdown", (event) => {
    if (popup.hidden) return;
    const target = event.target as Node;
    if (!popup.contains(target) && !board.contains(target)) close();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
  });

  return {
    set(next) {
      ids = [...next];
      close();
      render();
    },
  };
}
