export const VISION_HTML = `
<main class="app">
  <header class="app-head">
    <h1>Ricochet Robots<span class="app-sub">photo in, solution out</span></h1>
    <a class="repo" href="https://github.com/radomir-dev/ricochet-robots" target="_blank" rel="noopener" aria-label="Source on GitHub">
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/></svg>
    </a>
  </header>

  <div class="layout">
  <section class="source">
    <div class="pick">
      <label id="camera-button" class="button primary big" for="camera-input" hidden>Take a photo</label>
      <input id="camera-input" class="visually-hidden" type="file" accept="image/*" capture="environment" />
      <label class="button big" for="upload-input">Upload a photo</label>
      <input id="upload-input" class="visually-hidden" type="file" accept="image/*" />
      <button id="samples-open" class="big" type="button">Try a sample</button>
    </div>
    <p id="paste-hint" class="paste-hint" hidden
      >or paste a screenshot with <kbd>Ctrl</kbd>+<kbd>V</kbd></p
    >
    <p id="photo-status" class="status"></p>
  </section>

  <section class="stage">
    <div class="board-tools">
      <label class="toggle"><input id="show-photo" type="checkbox" /> Show photo</label>
      <label class="toggle"><input id="fix-corners" type="checkbox" /> Fix corners</label>
      <label class="toggle"><input id="four-robots" type="checkbox" /> 4 robots</label>
      <button id="copy-link" class="copy-link" type="button" title="Copy a link to this board">Copy link</button>
    </div>
    <div id="photo-box" class="photo-box">
      <p id="photo-placeholder" class="photo-placeholder">Your board will appear here</p>
      <canvas id="photo" class="photo" hidden></canvas>
      <div id="board" class="board html-board" hidden></div>
    </div>

    <section id="player" class="playback" hidden>
      <button class="player-reset" type="button" title="Back to the start"></button>
      <button class="player-prev" type="button" title="Previous move"></button>
      <button class="player-play" type="button" title="Play"></button>
      <button class="player-next" type="button" title="Next move"></button>
      <span class="player-count hint">0 / 0</span>
      <p class="solving-note" hidden>Finding the shortest route…</p>
      <ol class="steps player-steps"></ol>
    </section>

    <p id="credit" class="credit" hidden>
      <span id="credit-text"></span>
      <a id="share-link" class="share-link" href="#" target="_blank" rel="noopener" hidden
        >Open it on his site<svg class="external" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M14 4h6v6M20 4l-8 8" />
          <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></svg
      ></a>
    </p>
  </section>
  </div>

  <dialog id="samples-dialog" class="samples-dialog" aria-labelledby="samples-title">
    <header class="samples-head">
      <h2 id="samples-title">Try a sample</h2>
      <form method="dialog"><button class="samples-close" aria-label="Close">×</button></form>
    </header>
    <div id="samples-groups" class="samples-groups"></div>
  </dialog>

  <footer class="app-foot">
    <a class="watermark" href="https://radomir.dev/" target="_blank" rel="noopener">radomir.dev</a>
  </footer>
</main>
`;
