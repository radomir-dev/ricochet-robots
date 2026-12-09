import css from "./home.css?inline";

const github = `https://github.com/${__REPO__}`;

export const html = `
<a class="source" href="${github}" target="_blank" rel="noopener" aria-label="Source on GitHub">
  <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>
</a>
<main>
  <h1>Ricochet Robots</h1>
  <p class="lede">My favourite board game, and the tools I keep building around it.</p>

  <h2>Projects</h2>
  <ul>
    <li>
      <a class="name" href="${github}/tree/main/src/bench">ricochet-robots-bench</a>
      <span class="what">A harness that runs every engine over the same boards and compares them: fewer moves wins, time only breaks a tie. Ships a corpus of photographed games and the tournament boards used to test them.</span>
    </li>
    <li>
      <a class="name" href="${github}/tree/main/src/vision">ricochet-robots-vision</a>
      <span class="what">Turns a photograph of the physical board into a puzzle a solver can read: robots, walls, mirrors and the target, decoded from the tiles.</span>
    </li>
  </ul>

  <p><a href="vision/">Read a board from a photo</a> — walls, robots, mirrors and the target are
  decoded on the page, nothing is uploaded, and the shortest route is found in a worker.</p>

  <p>These used to be three repositories. The rules, the board rendering and the external engines were
  duplicated in each, so they now share one: <a href="${github}">ricochet-robots</a>.</p>

  <h2>The game</h2>
  <p>Ricochet Robots was designed by Alex Randolph. It is published by Ravensburger and Hans im Glück, and in English by Rio Grande Games. The name and the game belong to them.</p>
  <p>Nothing here is official or affiliated with any of them. It is a set of unofficial tools, written because the game is worth the trouble.</p>

  <footer>
    Built by <a href="https://radomir.dev/">Radomir</a>. Solver credits are recorded per solver, by name and licence, in each project.
  </footer>
</main>
<a class="mark author" href="https://radomir.dev/">author: radomir.dev</a>
<a class="mark version" href="${github}/releases/tag/v${__VERSION__}">v${__VERSION__}</a>
`;

export const styles = css;
export const icon = "favicon.svg";
export const theme = "#fbfaf7";
