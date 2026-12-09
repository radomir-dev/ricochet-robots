import type { ReactNode } from "react";
import { Link } from "react-router";
import { GitHubIcon } from "./GitHubIcon";

const github = `https://github.com/${__REPO__}`;

// A preview names its pull request, a release names its tag.
const versionHref = __VERSION__.startsWith("pr-")
  ? `${github}/pull/${__VERSION__.slice(3)}`
  : `${github}/releases/tag/v${__VERSION__}`;

type LayoutProps = {
  /** The column the page is laid out in. */
  measure: "wide" | "narrow";
  /** The game's credit belongs on the page that introduces it, not inside the tool. */
  credit?: boolean;
  children: ReactNode;
};

/** The bar and the footer every page shares. */
export function Layout({ measure, credit = false, children }: LayoutProps) {
  return (
    <div className={measure === "narrow" ? "app" : "page"}>
      <header className="bar">
        <Link className="wordmark" to="/">
          Ricochet Robots
        </Link>
        <a className="source" href={github} target="_blank" rel="noopener" aria-label="Source on GitHub">
          <GitHubIcon />
        </a>
      </header>

      {children}

      <footer className={credit ? "legal credit" : "legal"}>
        {credit && (
          <p>
            Ricochet Robots was designed by Alex Randolph. It is published by Ravensburger and Hans im Glück, in English
            by Rio Grande Games. This is an unofficial project, unaffiliated with them.
          </p>
        )}
        <div className="marks">
          <a href="https://radomir.dev/">author: radomir.dev</a>
          <a href={versionHref}>v{__VERSION__}</a>
        </div>
      </footer>
    </div>
  );
}
