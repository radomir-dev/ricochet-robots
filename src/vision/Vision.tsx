import "./styles.css";
import { useEffect, useRef } from "react";
import { Link } from "react-router";
import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useLocalStorage } from "usehooks-ts";
import { GitHubIcon } from "../GitHubIcon";
import { usePageMeta } from "../usePageMeta";
import { mountVision, type VisionController } from "./controller";
import type { VisionLink } from "./link";

const github = `https://github.com/${__REPO__}`;
// A preview names its pull request, a release names its tag.
const versionHref = __VERSION__.startsWith("pr-")
  ? `${github}/pull/${__VERSION__.slice(3)}`
  : `${github}/releases/tag/v${__VERSION__}`;

const parsers = {
  sample: parseAsString.withDefault(""),
  board: parseAsString.withDefault(""),
  robots: parseAsStringLiteral(["4", "5"] as const).withDefault("5"),
};

export function Vision() {
  usePageMeta({
    title: "Ricochet Robots Vision",
    icon: "vision/favicon.svg",
    theme: "#f4efe4",
    description: "Read a Ricochet Robots board from a photo and get the shortest route.",
  });

  const [query, setQuery] = useQueryStates(parsers, { history: "replace" });
  const [showPhoto, setShowPhoto] = useLocalStorage(
    "ricochet.pref.show-photo",
    () => window.matchMedia("(min-width: 901px)").matches,
  );
  const [fixCorners, setFixCorners] = useLocalStorage("ricochet.pref.fix-corners", false);

  const root = useRef<HTMLElement>(null);
  const controller = useRef<VisionController | null>(null);
  const initial = useRef({ link: toLink(query), prefs: { showPhoto, fixCorners } });

  useEffect(() => {
    const instance = mountVision(root.current!, {
      link: initial.current.link,
      prefs: initial.current.prefs,
      onLink: (next) => {
        void setQuery({ sample: next.sample ?? "", board: next.board ?? "", robots: next.robots ? "4" : "5" });
      },
      onPrefs: (patch) => {
        if (patch.showPhoto !== undefined) setShowPhoto(patch.showPhoto);
        if (patch.fixCorners !== undefined) setFixCorners(patch.fixCorners);
      },
    });
    controller.current = instance;
    return () => {
      instance.destroy();
      controller.current = null;
    };
  }, []);

  useEffect(() => {
    void controller.current?.open(toLink(query));
  }, [query.sample, query.board, query.robots]);

  useEffect(() => {
    controller.current?.setPrefs({ showPhoto, fixCorners });
  }, [showPhoto, fixCorners]);

  return (
    <main className="app" ref={root}>
      <header className="bar">
        <Link className="wordmark" to="/">
          Ricochet Robots
        </Link>
        <a className="source" href={github} target="_blank" rel="noopener" aria-label="Source on GitHub">
          <GitHubIcon />
        </a>
      </header>

      <h1>Vision</h1>

      <section className="upload">
        <div className="pick">
          <label className="button primary big" htmlFor="upload-input">
            <span className="when-fine">Upload a photo</span>
            <span className="when-coarse">Take a photo</span>
          </label>
          <input id="upload-input" className="visually-hidden" type="file" accept="image/*" />
          <button id="samples-open" className="big" type="button">
            Try a sample
          </button>
        </div>
        <p id="paste-hint" className="paste-hint">
          or paste a screenshot with <kbd>Ctrl</kbd>+<kbd>V</kbd>
        </p>
        <p id="photo-status" className="status" />
      </section>

      <section className="stage">
        <div className="board-tools">
          <label className="toggle">
            <input id="show-photo" type="checkbox" /> Show photo
          </label>
          <label className="toggle">
            <input id="fix-corners" type="checkbox" /> Fix corners if we cannot find them
          </label>
          <label className="toggle">
            <input id="four-robots" type="checkbox" /> 4 robots
          </label>
          <button id="copy-link" className="copy-link" type="button" title="Copy a link to this board">
            Copy link
          </button>
        </div>
        <div id="photo-box" className="photo-box">
          <p id="photo-placeholder" className="photo-placeholder">
            The board appears here.
          </p>
          <canvas id="photo" className="photo" hidden />
          <div id="board" className="board html-board" hidden />
        </div>

        <section id="player" className="playback" hidden>
          <button className="player-reset" type="button" title="Back to the start" />
          <button className="player-prev" type="button" title="Previous move" />
          <button className="player-play" type="button" title="Play" />
          <button className="player-next" type="button" title="Next move" />
          <span className="player-count hint">0 / 0</span>
          <p className="solving-note" hidden>
            Finding the shortest route…
          </p>
          <ol className="player-steps" />
        </section>

        <p id="credit" className="credit" hidden>
          <span id="credit-text" />
          <a id="share-link" className="share-link" href="#" target="_blank" rel="noopener" hidden>
            Open it on his site
            <svg className="external" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M14 4h6v6M20 4l-8 8" />
              <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
            </svg>
          </a>
        </p>
      </section>

      <dialog id="samples-dialog" className="samples-dialog" aria-labelledby="samples-title">
        <header className="samples-head">
          <h2 id="samples-title">Try a sample</h2>
          <form method="dialog">
            <button className="samples-close" aria-label="Close">
              ×
            </button>
          </form>
        </header>
        <div id="samples-groups" className="samples-groups" />
      </dialog>

      <footer className="legal">
        <p>
          Ricochet Robots was designed by Alex Randolph. It is published by Ravensburger and Hans im Glück, in English
          by Rio Grande Games. This is an unofficial project, unaffiliated with them.
        </p>
        <div className="marks">
          <a href="https://radomir.dev/">author: radomir.dev</a>
          <a href={versionHref}>v{__VERSION__}</a>
        </div>
      </footer>
    </main>
  );
}

function toLink(query: { sample: string; board: string; robots: "4" | "5" }): VisionLink {
  return { sample: query.sample || null, board: query.board || null, robots: query.robots === "4" };
}
