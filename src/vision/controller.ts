import type { Board, Cell, RobotColor } from "./solver/boardState";
import type { CenterSymbol } from "./cv/centerSymbol";
import type { Point } from "./cv/homography";
import type { Quarter } from "./cv/quarters";
import { CornerPicker } from "./ui/cornerPicker";
import { HtmlBoard } from "../board/index.js";
import "../board/board.css";
import { SolutionPlayer, type Solution } from "../board/index.js";
import { openSymbolPicker, type SymbolChoice } from "./ui/symbolPicker";
import { scanPhoto, solveBoard } from "./browser/api";
import { decodeBoard, encodeBoard, scanOf, type BoardState } from "./share/boardLink";
import { linkKey, type VisionLink } from "./link";
import { BUCKETS, bucketOf, DEPTHS, FOUR_ROBOTS, stem, type Bucket } from "./samples";

interface Scan {
  corners: Point[];
  autoCorners: Point[] | null;
  link?: string | null;
  board: { hWalls: number[]; vWalls: number[]; robots: Board["robots"] };
  quarters: Array<{ id: string; color: string }>;
  centerSymbol: (CenterSymbol & { cell: Cell }) | null;
  centerOffset: Cell;
  grid: { xs: number[]; ys: number[] };
  mirrors: Array<{ x: number; y: number; left: boolean; colour: string }>;
  targets: Array<{ label: string; cell: Cell; colour: RobotColor | "any" }>;
  chosen: number;
  solution: Solution | null;
  warped: string;
}

export interface VisionPrefs {
  showPhoto: boolean;
  fixCorners: boolean;
}

export interface VisionOptions {
  link: VisionLink;
  prefs: VisionPrefs;
  onLink: (link: VisionLink) => void;
  onPrefs: (patch: Partial<VisionPrefs>) => void;
}

export interface VisionController {
  open: (link: VisionLink) => Promise<void>;
  setPrefs: (prefs: VisionPrefs) => void;
  destroy: () => void;
}

export function mountVision(root: HTMLElement, options: VisionOptions): VisionController {
  function required<T extends Element>(selector: string): T {
    const element = root.querySelector<T>(selector);
    if (!element) throw new Error(`${selector} is missing`);
    return element;
  }

  const uploadInput = required<HTMLInputElement>("#upload-input");
  const photoCanvas = required<HTMLCanvasElement>("#photo");
  const photoPlaceholder = required<HTMLParagraphElement>("#photo-placeholder");
  const photoStatus = required<HTMLParagraphElement>("#photo-status");
  const boardHost = required<HTMLDivElement>("#board");
  const showPhoto = required<HTMLInputElement>("#show-photo");
  const fixCorners = required<HTMLInputElement>("#fix-corners");
  const fourRobots = required<HTMLInputElement>("#four-robots");
  const copyLinkButton = required<HTMLButtonElement>("#copy-link");
  const credit = required<HTMLParagraphElement>("#credit");
  const creditText = required<HTMLSpanElement>("#credit-text");
  const shareLink = required<HTMLAnchorElement>("#share-link");
  const playerHost = required<HTMLElement>("#player");
  const solvingNote = required<HTMLParagraphElement>(".solving-note");
  const stepsList = required<HTMLOListElement>(".player-steps");

  let file: string | null = null;
  let photo: ImageData | null = null;
  /** The sample photo this view opened, so a link can point at it again. */
  let linkedSample: string | null = null;
  let applyingLink = false;
  let lastLink = "";
  let scan: Scan | null = null;
  let picker: CornerPicker | null = null;
  let board: Board | null = null;
  let boardImage: ImageData | null = null;
  let robots: Board["robots"] = { red: null, yellow: null, green: null, blue: null, black: null };
  let timer = 0;

  const view = new HtmlBoard(
    boardHost,
    onRobotMoved,
    () => {
      player.stop();
      view.setRobotsOnly(robots);
    },
    () => openSymbolPicker(boardHost, chooseCentreSymbol),
  );
  const player = new SolutionPlayer(playerHost, view, () => robots);

  async function api<T>(path: string, body?: unknown): Promise<T> {
    const response = await fetch(
      path,
      body === undefined
        ? undefined
        : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) },
    );
    if (!response.ok) throw new Error(await response.text());
    return response.json() as Promise<T>;
  }

  function uploadName(blob: Blob): string {
    const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
    const type = blob.type.includes("png") ? "png" : "jpg";
    return `upload-${stamp}-${Math.random().toString(36).slice(2, 6)}.${type}`;
  }

  function chosenFile(input: HTMLInputElement): File | null {
    const picked = input.files?.[0] ?? null;
    input.value = "";
    return picked;
  }

  uploadInput.addEventListener("change", () => {
    const picked = chosenFile(uploadInput);
    if (picked) void startPhoto(picked);
  });

  const pasteHint = required<HTMLParagraphElement>("#paste-hint");
  const samplesButton = required<HTMLButtonElement>("#samples-open");
  const samplesDialog = required<HTMLDialogElement>("#samples-dialog");
  const samplesGroups = required<HTMLDivElement>("#samples-groups");

  // The paste hint means nothing on a touch screen.
  const touchScreen = window.matchMedia("(pointer: coarse)").matches;
  pasteHint.hidden = touchScreen;

  samplesButton.addEventListener("click", () => {
    samplesDialog.showModal();
    void fillSamples();
  });
  samplesDialog.addEventListener("click", (event) => {
    if (event.target === samplesDialog) samplesDialog.close();
  });

  function onPaste(event: ClipboardEvent): void {
    const files = Array.from(event.clipboardData?.files ?? []);
    const image = files.find((item) => item.type.startsWith("image/")) ?? files[0];
    if (!image) return;
    event.preventDefault();
    void startPhoto(image);
  }
  document.addEventListener("paste", onPaste);

  interface Sample {
    file: string;
    thumb?: string;
  }

  let samplesFilled = false;

  /** The photos this page already has, gathered into how hard they are. */
  async function fillSamples(): Promise<void> {
    if (samplesFilled) return;
    samplesFilled = true;
    try {
      const samples = (__STATIC__ ? await staticSamples() : await api<Sample[]>("/api/samples")).filter(
        (one) => one.file,
      );
      const groups = new Map<Bucket, Sample[]>();
      for (const one of samples) {
        const bucket = bucketOf(one.file);
        groups.set(bucket, [...(groups.get(bucket) ?? []), one]);
      }

      for (const { id, title, note } of BUCKETS) {
        const members = groups.get(id);
        if (!members?.length) continue;
        members.sort((a, b) => {
          const left = DEPTHS[stem(a.file)] ?? Number.POSITIVE_INFINITY;
          const right = DEPTHS[stem(b.file)] ?? Number.POSITIVE_INFINITY;
          return left - right || a.file.localeCompare(b.file);
        });

        const section = document.createElement("section");
        section.className = "samples-group";
        const heading = document.createElement("h3");
        heading.textContent = title;
        const sub = document.createElement("span");
        sub.className = "samples-note";
        sub.textContent = note;
        heading.append(sub);

        const list = document.createElement("ul");
        list.className = "samples-list";
        for (const sample of members) list.append(sampleTile(sample));
        section.append(heading, list);
        samplesGroups.append(section);
      }
    } catch (error) {
      samplesGroups.textContent = `samples could not be loaded: ${error instanceof Error ? error.message : String(error)}`;
    }
  }

  function sampleTile(sample: Sample): HTMLLIElement {
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "sample-tile";
    button.title = sample.file;

    const image = document.createElement("img");
    image.loading = "lazy";
    image.alt = "";
    image.src = __STATIC__
      ? sampleUrl(sample.thumb ?? sample.file)
      : `/api/image/${encodeURIComponent(sample.file)}?w=200`;

    const depth = DEPTHS[stem(sample.file)];
    const caption = document.createElement("span");
    caption.className = "sample-caption";
    caption.textContent = depth === undefined ? "unresolved" : `${depth} moves`;
    if (FOUR_ROBOTS.has(stem(sample.file))) {
      const badge = document.createElement("span");
      badge.className = "sample-badge";
      badge.textContent = "4 robots";
      caption.append(badge);
    }

    button.append(image, caption);
    button.addEventListener("click", () => {
      samplesDialog.close();
      void openSample(sample.file);
    });
    item.append(button);
    return item;
  }

  /** Static samples live under the app's base, wherever that is: /vision may lose its slash. */
  function sampleUrl(path: string): string {
    return `${import.meta.env.BASE_URL}vision/samples/${path.replace(/^samples\//, "")}`;
  }

  async function staticSamples(): Promise<Sample[]> {
    const response = await fetch(sampleUrl("manifest.json"));
    if (!response.ok) return [];
    const entries = (await response.json()) as Array<{ file: string; thumb: string }>;
    return entries.map((entry) => ({ file: `samples/full/${entry.file}`, thumb: entry.thumb }));
  }

  async function openSample(file: string): Promise<void> {
    linkedSample = stem(file);
    try {
      const source = __STATIC__ ? sampleUrl(file) : `/api/image/${encodeURIComponent(file)}`;
      const response = await fetch(source);
      if (!response.ok) throw new Error(await response.text());
      const blob = await response.blob();
      await startPhoto(new File([blob], file, { type: blob.type || "image/jpeg" }), true);
    } catch (error) {
      photoStatus.textContent = `that sample could not be opened: ${error instanceof Error ? error.message : String(error)}`;
    }
  }

  async function decode(picked: File): Promise<ImageData> {
    const bitmap = await createImageBitmap(picked);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
    return canvas.getContext("2d")!.getImageData(0, 0, bitmap.width, bitmap.height);
  }

  async function startPhoto(picked: File, fromSample = false): Promise<void> {
    if (!fromSample) linkedSample = null;
    player.setSolution(null);
    playerHost.hidden = true;
    credit.hidden = true;
    const url = URL.createObjectURL(picked);
    try {
      const image = await loadImage(url);
      photoCanvas.hidden = false;
      photoPlaceholder.hidden = true;
      picker?.destroy();
      picker = new CornerPicker(
        photoCanvas,
        image,
        insetCorners(image.naturalWidth, image.naturalHeight),
        onCornersMoved,
      );
      photoStatus.textContent = __STATIC__ ? "Finding the board…" : "Uploading…";
      try {
        if (__STATIC__) {
          photo = await decode(picked);
          file = "local";
        } else {
          const name = uploadName(picked);
          const response = await fetch(`/api/upload?name=${encodeURIComponent(name)}`, {
            method: "POST",
            body: picked,
          });
          if (!response.ok) throw new Error(await response.text());
          file = name;
        }
        await runScan(null);
      } catch (error) {
        photoStatus.textContent = `Upload failed: ${String(error)}`;
      }
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function loadImage(url: string): Promise<HTMLImageElement> {
    return new Promise((done, reject) => {
      const image = new Image();
      image.onload = () => done(image);
      image.onerror = () => reject(new Error("the photo could not be decoded"));
      image.src = url;
    });
  }

  function onCornersMoved(): void {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (picker) void runScan(picker.corners);
    }, 250);
  }

  async function runScan(corners: Point[] | null): Promise<void> {
    if (!file) return;
    photoStatus.textContent = "Finding the board…";
    try {
      const result = __STATIC__
        ? imageDataUrl(await scanPhoto(photo!, corners))
        : await api<Scan>("/api/scan", { file, corners });
      scan = result;
      seedBoard(result);
      if (!corners && picker) picker.setCorners(result.corners);
      boardImage = await warpedImage(result.warped);
      paintBoard();
      paintVisibility();
      updateStatus();
      applySolution(result.solution);
      photosAvailable(true);
      if (!result.solution) void resolve();
      syncLink();
    } catch (error) {
      photoStatus.textContent = `Scan failed: ${String(error)}`;
    }
  }

  /** The worker hands back pixels, since a worker has no canvas to turn them into a data url. */
  function imageDataUrl(result: unknown): Scan {
    const scan = result as Omit<Scan, "warped"> & {
      warped: string | { width: number; height: number; data: Uint8ClampedArray };
    };
    const warped = scan.warped;
    if (typeof warped === "string") return { ...scan, warped };
    const canvas = document.createElement("canvas");
    canvas.width = warped.width;
    canvas.height = warped.height;
    canvas
      .getContext("2d")!
      .putImageData(new ImageData(warped.data as Uint8ClampedArray<ArrayBuffer>, warped.width, warped.height), 0, 0);
    return { ...scan, warped: canvas.toDataURL("image/png") };
  }

  function seedBoard(result: Scan): void {
    board = {
      hWalls: Uint16Array.from(result.board.hWalls),
      vWalls: Uint16Array.from(result.board.vWalls),
      robots: result.board.robots,
    };
    robots = { ...result.board.robots };
    if (!applyingLink) fourRobots.checked = false;
  }

  function paintBoard(): void {
    if (!scan || !board || !boardImage) return;
    const target = scan.targets[scan.chosen];
    view.setRobots(boardImage, board, scan.centerSymbol, scan.quarters as unknown as Quarter[]);
    view.setMirrors(scan.mirrors as never);
    view.setTargets(
      scan.targets.map((mark) => ({
        ...mark,
        shape: mark.label === "vortex" ? "vortex" : mark.label.split(" ")[1],
      })),
      true,
    );
    view.setTarget(target?.cell ?? null, target?.colour ?? "any");
  }

  // His engine is the one that answers, so the credit names it and links to it.
  const CREDIT =
    'Solution found with <a href="https://www.npmjs.com/package/ricochetrobots" target="_blank" rel="noopener">ricochetrobots</a> ' +
    'by <a href="https://kevincox.ca/" target="_blank" rel="noopener">Kevin Cox</a> (Apache-2.0).';

  const CENTRE_SHAPE: Record<SymbolChoice["shape"], NonNullable<Scan["centerSymbol"]>["shape"]> = {
    circle: "moon",
    triangle: "triangle",
    square: "planet",
    hex: "star",
    vortex: "vortex",
  };

  function chooseCentreSymbol(choice: SymbolChoice): void {
    if (!scan) return;
    const label = choice.shape === "vortex" ? "vortex" : `${choice.colour} ${choice.shape}`;
    const index = scan.targets.findIndex((target) => target.label === label);
    if (index < 0) return;
    scan.chosen = index;
    scan.centerSymbol = {
      color: choice.colour === "any" ? "vortex" : choice.colour,
      shape: CENTRE_SHAPE[choice.shape],
      cell: scan.centerSymbol?.cell ?? { x: 7, y: 7 },
    };
    paintBoard();
    void resolve();
  }

  /**
   * One view: the photo and the drawn board share a box. The photo shows while its corners are
   * being corrected, the board shows otherwise, and picking a new photo never takes the controls
   * away.
   */
  function paintVisibility(): void {
    const photoMode = fixCorners.checked && picker !== null;
    photoCanvas.hidden = !photoMode;
    boardHost.hidden = photoMode || !scan;
    photoPlaceholder.hidden = Boolean(scan) || photoMode;
  }

  showPhoto.checked = options.prefs.showPhoto;
  fixCorners.checked = options.prefs.fixCorners;
  view.setShowPhoto(options.prefs.showPhoto);

  showPhoto.addEventListener("change", () => {
    view.setShowPhoto(showPhoto.checked);
    options.onPrefs({ showPhoto: showPhoto.checked });
  });
  fixCorners.addEventListener("change", () => {
    if (fixCorners.checked && picker) picker.setCorners(picker.corners);
    options.onPrefs({ fixCorners: fixCorners.checked });
    paintVisibility();
    updateStatus();
  });

  /* Playing the route on the photo is unreadable, so pressing play puts the drawn board back. The
     listener runs in the capture phase, before the player starts the first move. */
  playerHost.addEventListener(
    "click",
    (event) => {
      if (!fixCorners.checked) return;
      if (!(event.target as Element | null)?.closest(".player-play")) return;
      fixCorners.checked = false;
      options.onPrefs({ fixCorners: false });
      paintVisibility();
      updateStatus();
    },
    true,
  );

  /* A board can be tried with four robots: the black one comes off, and his engine parks the spare
     in the sealed centre. It is a what-if, so it is off until asked for. */
  fourRobots.addEventListener("change", () => {
    syncLink();
    applyFourRobots();
  });

  function applyFourRobots(): void {
    if (!scan || !board) return;
    // Remove the key rather than null it: the board parks any robot it is given as absent, and a
    // parked black would sit in the row along the bottom as if it were still in the game.
    const next: Partial<Record<RobotColor, Cell | null>> = { ...board.robots };
    if (fourRobots.checked) delete next.black;
    else if (scan.board.robots.black) next.black = scan.board.robots.black;
    board.robots = next as unknown as Board["robots"];
    robots = { ...next } as unknown as Board["robots"];
    paintBoard();
    updateStatus();
    void resolve();
  }

  function onRobotMoved(): void {
    syncLink();
    const picked = view.getRobots();
    player.stop();
    robots = picked as typeof robots;
    view.setRobotsOnly(picked);
    void resolve();
  }

  /**
   * Deep links are query parameters: `sample=<stem>` for one of ours, `board=<code>` for a board
   * read somewhere else, and `robots=4` for the four-robot what-if.
   */
  function linkOf(): VisionLink {
    return {
      sample: linkedSample,
      board: linkedSample ? null : encodeBoard(snapshotOf()),
      robots: fourRobots.checked,
    };
  }

  function syncLink(): void {
    if (applyingLink || !scan) return;
    const next = linkOf();
    const key = linkKey(next);
    if (key === lastLink) return;
    lastLink = key;
    options.onLink(next);
  }

  function linkUrl(link: VisionLink): string {
    const url = new URL(location.href);
    url.hash = "";
    for (const name of ["sample", "board", "robots"]) url.searchParams.delete(name);
    if (link.sample) url.searchParams.set("sample", link.sample);
    else if (link.board) url.searchParams.set("board", link.board);
    if (link.robots) url.searchParams.set("robots", "4");
    return url.toString();
  }

  function snapshotOf(): BoardState {
    return {
      hWalls: Array.from(scan!.board.hWalls),
      vWalls: Array.from(scan!.board.vWalls),
      robots,
      quarters: scan!.quarters as Array<{ id: string; color: string }>,
      centerSymbol: scan!.centerSymbol,
      chosen: scan!.chosen,
    };
  }

  /** A board with no photo behind it: the photo toggles grey out until a photo arrives. */
  function photosAvailable(has: boolean, clear = true): void {
    showPhoto.disabled = !has;
    fixCorners.disabled = !has;
    if (!has && clear) {
      showPhoto.checked = false;
      view.setShowPhoto(false);
      fixCorners.checked = false;
      options.onPrefs({ showPhoto: false, fixCorners: false });
    }
  }

  function openSnapshot(state: BoardState): void {
    const parts = scanOf(state);
    scan = {
      corners: [],
      autoCorners: null,
      link: null,
      board: parts.board,
      quarters: state.quarters,
      centerSymbol: state.centerSymbol,
      centerOffset: { x: 0, y: 0 },
      grid: { xs: [], ys: [] },
      mirrors: parts.mirrors,
      targets: parts.targets,
      chosen: state.chosen,
      solution: null,
      warped: "",
    } as Scan;
    seedBoard(scan);
    boardImage = new ImageData(128, 128);
    photoCanvas.hidden = true;
    photoPlaceholder.hidden = true;
    boardHost.hidden = false;
    photosAvailable(false);
    paintBoard();
    updateStatus();
    void resolve();
  }

  async function open(next: VisionLink): Promise<void> {
    const key = linkKey(next);
    if (key === lastLink) return;
    lastLink = key;
    applyingLink = true;
    try {
      fourRobots.checked = next.robots;
      if (next.board) {
        const state = decodeBoard(next.board);
        if (state) openSnapshot(state);
        applyFourRobots();
        return;
      }

      if (next.sample) {
        const match = (await listSamples()).find((one) => stem(one.file) === next.sample);
        if (match) await openSample(match.file);
        applyFourRobots();
      }
    } finally {
      applyingLink = false;
    }
  }

  function setPrefs(next: VisionPrefs): void {
    if (showPhoto.checked !== next.showPhoto) {
      showPhoto.checked = next.showPhoto;
      view.setShowPhoto(next.showPhoto);
    }
    if (fixCorners.checked !== next.fixCorners) {
      fixCorners.checked = next.fixCorners;
      if (next.fixCorners && picker) picker.setCorners(picker.corners);
      paintVisibility();
      updateStatus();
    }
  }

  async function listSamples(): Promise<Sample[]> {
    try {
      return __STATIC__ ? await staticSamples() : await api<Sample[]>("/api/samples");
    } catch {
      return [];
    }
  }

  copyLinkButton.addEventListener("click", async () => {
    if (!scan) return;
    syncLink();
    const url = linkUrl(linkOf());
    try {
      await withTimeout(navigator.clipboard.writeText(url), 1200);
      copyLinkButton.textContent = "Copied";
    } catch {
      // Clipboard access can be refused outright; hand the URL over instead of failing silently.
      photoStatus.textContent = url;
      copyLinkButton.textContent = "Copy the link above";
    }
    window.setTimeout(() => (copyLinkButton.textContent = "Copy link"), 2500);
  });

  function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
    return Promise.race([
      work,
      new Promise<T>((_, reject) => window.setTimeout(() => reject(new Error("timed out")), ms)),
    ]);
  }

  const solveCache = new Map<string, { solution: Solution | null; missing?: boolean }>();

  async function resolve(): Promise<void> {
    if (!scan || !board) return;
    const target = scan.targets[scan.chosen];
    if (!target) return;
    const key = JSON.stringify({ robots, target });
    const cached = solveCache.get(key);
    if (cached) {
      applyResult(cached);
      return;
    }
    setSolving(true);
    try {
      const result = __STATIC__
        ? ((await solveBoard({
            board: { hWalls: scan.board.hWalls, vWalls: scan.board.vWalls, robots },
            quarters: scan.quarters as Array<{ id: string; color: string }>,
            target,
          })) as { solution: Solution | null; missing?: boolean })
        : await api<{ solution: Solution | null; missing?: boolean }>("/api/solve", {
            board: { hWalls: scan.board.hWalls, vWalls: scan.board.vWalls, robots },
            quarters: scan.quarters,
            target,
          });
      solveCache.set(key, result);
      while (solveCache.size > 20) solveCache.delete(solveCache.keys().next().value as string);
      scan.solution = result.solution;
      applyResult(result);
    } catch (error) {
      photoStatus.textContent = `Solve failed: ${String(error)}`;
    } finally {
      setSolving(false);
    }
  }

  function setSolving(active: boolean): void {
    solvingNote.hidden = !active;
    stepsList.hidden = active;
    playerHost.hidden = !active && !player.visible;
  }

  function applyResult(result: {
    solution: Solution | null;
    link?: string | null;
    missing?: boolean;
    answer?: { solver?: unknown };
  }): void {
    creditText.innerHTML = CREDIT;
    if (scan) {
      scan.solution = result.solution;
      scan.link = result.link ?? scan.link;
    }
    const refused = (result.answer as { refused?: string } | undefined)?.refused;
    const exhausted = !refused && result.solution === null && Boolean(result.answer);
    updateStatus(result.missing ?? false, refused, exhausted);
    applySolution(result.solution);
  }

  /** One line for the whole page: how many robots there are, and what to do about them. */
  function updateStatus(missing = false, refused?: string, exhausted = false): void {
    if (!board) return;
    const total = fourRobots.checked ? 4 : 5;
    const count = Object.values(robots).filter(Boolean).length;
    const hint = fixCorners.checked
      ? "move a corner if the photo looks off"
      : "move any robot we placed in the wrong spot";

    if (missing) {
      photoStatus.textContent = `${count} of ${total} robots — drag the missing one onto the board.`;
    } else if (refused) {
      photoStatus.textContent = `This board cannot be solved here: ${refused}.`;
    } else if (exhausted) {
      photoStatus.textContent = `${count} of ${total} robots · no answer within the search budget.`;
    } else {
      photoStatus.textContent = `${count} of ${total} robots · ${hint}.`;
    }
  }

  function applySolution(solution: Solution | null): void {
    player.setSolution(solution);
    playerHost.hidden = !player.visible;
    credit.hidden = !solution;
    shareLink.hidden = !scan?.link;
    if (scan?.link) shareLink.href = scan.link;
  }

  function warpedImage(source: string): Promise<ImageData> {
    return new Promise((done, reject) => {
      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("no 2d context"));
        ctx.drawImage(image, 0, 0);
        done(ctx.getImageData(0, 0, canvas.width, canvas.height));
      };
      image.onerror = () => reject(new Error("warped image failed"));
      image.src = source;
    });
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

  photosAvailable(false, false);
  void open(options.link).catch((error) => console.error("the link could not be opened", error));

  return {
    open,
    setPrefs,
    destroy: () => {
      document.removeEventListener("paste", onPaste);
      window.clearTimeout(timer);
      picker?.destroy();
      player.destroy();
      view.destroy();
    },
  };
}
