import css from "./home.css?inline";
import boardImage from "./board.webp";
import photoImage from "./photo.webp";

const github = `https://github.com/${__REPO__}`;
const sample = "2026-08-17_IMG_20260817_232701878_MP";

export const html = `
<header class="bar">
  <span class="wordmark">Ricochet Robots</span>
  <a class="source" href="${github}" target="_blank" rel="noopener" aria-label="Source on GitHub">
    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>
  </a>
</header>

<main>
  <section class="hero">
    <div class="pitch">
      <h1>Photograph the board. Get the shortest route.</h1>
      <p class="lede">Walls, robots, mirrors and the target, read from a photo. The whole
      reader runs in your browser; nothing is uploaded.</p>
      <div class="actions">
        <a class="primary" href="vision/#sample=${sample}">Try a sample</a>
        <a class="secondary" href="vision/">Use your own photo</a>
      </div>
    </div>

    <figure class="pair">
      <img src="${photoImage}" width="640" height="640" alt="A Ricochet Robots board photographed from above" />
      <span class="arrow" aria-hidden="true">→</span>
      <img src="${boardImage}" width="640" height="640" alt="The same board read by the reader, with the route and the robots drawn" />
    </figure>
  </section>

  <ul class="proof">
    <li>
      <span class="dot red" aria-hidden="true"></span>
      <strong>Nothing uploaded</strong>
      <span>The photo is read on the page and never sent anywhere.</span>
    </li>
    <li>
      <span class="dot yellow" aria-hidden="true"></span>
      <strong>Crooked shots fixed</strong>
      <span>Drag the four corners and the board is read again.</span>
    </li>
    <li>
      <span class="dot blue" aria-hidden="true"></span>
      <strong>His engine, credited</strong>
      <span>Kevin Cox's solver finds the shortest route, four-robot boards included.</span>
    </li>
  </ul>

  <section class="steps">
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

<footer>
  <p>Ricochet Robots was designed by Alex Randolph. It is published by Ravensburger and Hans im Glück,
  in English by Rio Grande Games. This is an unofficial project, unaffiliated with them.</p>
</footer>

<a class="mark author" href="https://radomir.dev/">author: radomir.dev</a>
<a class="mark version" href="${github}/releases/tag/v${__VERSION__}">v${__VERSION__}</a>
`;

export const styles = css;
export const icon = "favicon.svg";
export const theme = "#f4efe4";
