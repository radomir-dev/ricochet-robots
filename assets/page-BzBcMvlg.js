var e=`:root{--lightningcss-light:initial;--lightningcss-dark: ;color-scheme:light dark;--paper:#f4efe4;--ink:#17150f;--muted:#6d6455;--rule:#ddd3c1;--accent:#a63a2a;--field:#d6cfc3}@media (prefers-color-scheme:dark){:root{--lightningcss-light: ;--lightningcss-dark:initial;--paper:#14120f;--ink:#ece5d8;--muted:#a79b87;--rule:#2c2822;--accent:#e8836f}}*{box-sizing:border-box}body{background:var(--paper);max-width:66rem;color:var(--ink);margin:0 auto;padding:0 1.5rem 5rem;font:16px/1.6 ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto,sans-serif}a{color:inherit}.bar{border-bottom:1px solid var(--rule);justify-content:space-between;align-items:center;padding:1.35rem 0;display:flex}.wordmark{letter-spacing:.14em;text-transform:uppercase;color:var(--muted);font:500 .78rem/1 ui-monospace,SF Mono,Menlo,monospace}.source{width:2rem;height:2rem;color:var(--muted);border-radius:50%;place-items:center;display:grid}.source:hover{color:var(--ink)}.source svg{fill:currentColor;width:1.15rem;height:1.15rem}.hero{align-items:center;gap:2.5rem;padding:3.5rem 0 3rem;display:grid}@media (min-width:920px){.hero{grid-template-columns:minmax(0,24rem) minmax(0,1fr);gap:3.5rem;padding:4.5rem 0 3.5rem}}h1{letter-spacing:-.02em;text-wrap:balance;margin:0 0 1.1rem;font-family:ui-serif,Georgia,Iowan Old Style,Palatino Linotype,serif;font-size:clamp(2.1rem,4.4vw,3.1rem);font-weight:600;line-height:1.06}.lede{max-width:34ch;color:var(--muted);margin:0 0 1.75rem;font-size:1.0625rem}.actions{flex-wrap:wrap;gap:.6rem;display:flex}.primary,.secondary{border-radius:6px;padding:.6rem 1.05rem;font-size:.95rem;font-weight:500;text-decoration:none;display:inline-block}.primary{background:var(--ink);color:var(--paper);border:1px solid var(--ink)}.primary:hover{background:var(--accent);border-color:var(--accent);color:var(--paper)}.secondary{border:1px solid var(--rule);color:var(--ink)}.secondary:hover{border-color:var(--ink)}.primary:focus-visible,.secondary:focus-visible,.source:focus-visible{outline:2px solid var(--accent);outline-offset:2px}.pair{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:.7rem;margin:0;display:grid}.pair img{border:1px solid var(--ink);border-radius:8px;width:100%;height:auto;display:block;box-shadow:0 10px 24px #14130f2e}.arrow{color:var(--muted);font:1.15rem/1 ui-monospace,SF Mono,Menlo,monospace}.proof{border-top:1px solid var(--rule);border-bottom:1px solid var(--rule);gap:1.4rem;margin:0;padding:2rem 0;list-style:none;display:grid}@media (min-width:720px){.proof{grid-template-columns:repeat(3,minmax(0,1fr));gap:2rem}}.proof li{grid-template-columns:auto minmax(0,1fr);align-content:start;gap:.1rem .65rem;display:grid}.dot{border:1px solid var(--ink);border-radius:50%;grid-row:span 2;width:.7rem;height:.7rem;margin-top:.42rem}.dot.red{background:#ef4444}.dot.yellow{background:#eab308}.dot.blue{background:#3b82f6}.proof strong{font-size:.95rem;font-weight:600}.proof li span:last-child{color:var(--muted);font-size:.92rem;line-height:1.45}.steps{padding:3rem 0 0}h2{letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin:0 0 1.5rem;font:500 .75rem/1 ui-monospace,SF Mono,Menlo,monospace}.steps ol{counter-reset:step;gap:1.5rem;margin:0;padding:0;list-style:none;display:grid}@media (min-width:720px){.steps ol{grid-template-columns:repeat(3,minmax(0,1fr));gap:2.5rem}}.steps li{counter-increment:step;border-top:1px solid var(--rule);padding-top:.9rem}.steps li>span{margin-bottom:.35rem;font-weight:600;display:block}.steps li>span:before{content:counter(step, decimal-leading-zero) "  ";color:var(--accent);letter-spacing:.06em;white-space:pre;font:.8rem/1 ui-monospace,SF Mono,Menlo,monospace}.steps p{color:var(--muted);margin:0;font-size:.92rem;line-height:1.5}footer{border-top:1px solid var(--rule);color:var(--muted);margin-top:3.5rem;padding-top:1rem;font-size:.82rem;line-height:1.55}footer p{max-width:62ch;margin:0}.mark{color:var(--muted);opacity:.7;font:11px/1.4 ui-monospace,SF Mono,Menlo,monospace;text-decoration:none;position:fixed;bottom:.7rem}.mark:hover{opacity:1}.mark.author{right:.9rem}.mark.version{left:.9rem}@media (max-width:560px){body{padding-bottom:3.5rem}.mark{opacity:.8;margin-top:1.5rem;margin-right:.9rem;display:inline-block;position:static}}`,t=`/ricochet-robots/assets/board-C7SUxl5A.webp`,n=`/ricochet-robots/assets/photo-De4iVx2N.webp`,r=`https://github.com/radomir-dev/ricochet-robots`,i=`
<header class="bar">
  <span class="wordmark">Ricochet Robots</span>
  <a class="source" href="${r}" target="_blank" rel="noopener" aria-label="Source on GitHub">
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
        <a class="primary" href="vision/#sample=2026-08-17_IMG_20260817_232701878_MP">Try a sample</a>
        <a class="secondary" href="vision/">Use your own photo</a>
      </div>
    </div>

    <figure class="pair">
      <img src="${n}" width="640" height="640" alt="A Ricochet Robots board photographed from above" />
      <span class="arrow" aria-hidden="true">→</span>
      <img src="${t}" width="640" height="640" alt="The same board read by the reader, with the route and the robots drawn" />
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
<a class="mark version" href="${r}/releases/tag/v1.1.0">v1.1.0</a>
`,a=e,o=`favicon.svg`,s=`#f4efe4`;export{i as html,o as icon,a as styles,s as theme};