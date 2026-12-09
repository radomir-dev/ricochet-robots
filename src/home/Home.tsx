import { Link } from "react-router";
import { GitHubIcon } from "../GitHubIcon";
import { usePageMeta } from "../usePageMeta";
import boardImage from "./board.webp";
import photoImage from "./photo.webp";
import "./home.css";

const github = `https://github.com/${__REPO__}`;
// A preview names its pull request, a release names its tag.
const versionHref = __VERSION__.startsWith("pr-")
  ? `${github}/pull/${__VERSION__.slice(3)}`
  : `${github}/releases/tag/v${__VERSION__}`;
const sample = "2026-08-17_IMG_20260817_232701878_MP";

export function Home() {
  usePageMeta({
    title: "Ricochet Robots — photograph the board",
    icon: "favicon.svg",
    theme: "#f4efe4",
    description:
      "Photograph a Ricochet Robots board and get the shortest route: walls, robots, mirrors and the target read in the browser.",
  });

  return (
    <div className="page">
      <header className="bar">
        <span className="wordmark">Ricochet Robots</span>
        <a className="source" href={github} target="_blank" rel="noopener" aria-label="Source on GitHub">
          <GitHubIcon />
        </a>
      </header>

      <main>
        <section className="hero">
          <div className="pitch">
            <h1>Photograph the board. Get the shortest route.</h1>
            <p className="lede">
              Walls, robots, mirrors and the target, read from a photo. The whole reader runs in your browser; nothing
              is uploaded.
            </p>
            <div className="actions">
              <Link className="primary" to={`/vision?sample=${sample}`}>
                Try a sample
              </Link>
              <Link className="secondary" to="/vision">
                Use your own photo
              </Link>
            </div>
          </div>

          <figure className="pair">
            <img src={photoImage} width={640} height={640} alt="A Ricochet Robots board photographed from above" />
            <span className="arrow" aria-hidden="true">
              →
            </span>
            <img
              src={boardImage}
              width={640}
              height={640}
              alt="The same board read by the reader, with the route and the robots drawn"
            />
          </figure>
        </section>

        <ul className="proof">
          <li>
            <span className="dot red" aria-hidden="true" />
            <strong>Nothing uploaded</strong>
            <span>The photo is read on the page and never sent anywhere.</span>
          </li>
          <li>
            <span className="dot yellow" aria-hidden="true" />
            <strong>Crooked shots fixed</strong>
            <span>Drag the four corners and the board is read again.</span>
          </li>
          <li>
            <span className="dot blue" aria-hidden="true" />
            <strong>His engine, credited</strong>
            <span>Kevin Cox's solver finds the shortest route, four-robot boards included.</span>
          </li>
        </ul>

        <section className="steps">
          <h2>How it works</h2>
          <ol>
            <li>
              <span>Take or upload a photo.</span>
              <p>A phone photo is enough; a screenshot of a digital board works too.</p>
            </li>
            <li>
              <span>The board is read tile by tile.</span>
              <p>Walls, robots, mirrors and the target, with the centre square found by itself.</p>
            </li>
            <li>
              <span>The route plays out.</span>
              <p>Move by move from where the robots stand, and the target that is nearest is the one asked for.</p>
            </li>
          </ol>
        </section>
      </main>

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
    </div>
  );
}
