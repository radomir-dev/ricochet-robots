# ricochet-robots-solver

A solver portfolio for [Ricochet Robots](https://boardgamegeek.com/boardgame/51/ricochet-robots).
One API, several engines, and every answer replayed against the board before it is returned, so
a result is either reproduced move by move or reported as illegal.

```sh
npm install ricochet-robots-solver
```

```ts
import { solve, parsePuzzle, replay } from "ricochet-robots-solver";

const answer = await solve(puzzle);

answer.solver;   // { name: "astar-slides", author: "Radomir", licence: "MIT", … }
answer.depth;    // 5
answer.moves;    // [{ robot: "red", dir: "N" }, …]
answer.verdict;  // { legal: true, reason: "ok" }
```

## What it does

1. Reads the puzzle with `parsePuzzle`, which rejects a board no engine could play.
2. Picks the best engine that can represent it — mirrors, robot count and board size decide.
3. Runs it, loading only that engine.
4. Replays the move list with a rules engine none of the solvers wrote, and hands back the
   verdict alongside the answer.

`solve` returns the engine that actually answered, not the portfolio, so a caller can credit
the author in the UI. `credits()` lists every engine with its licence and upstream link without
loading any of them.

## In the browser

Engines are imported lazily, so the main bundle stays small. To keep the page responsive, run
the solve in the worker this package ships:

```ts
import { solveInWorker } from "ricochet-robots-solver";

const answer = await solveInWorker(puzzle);
```

The worker speaks a plain envelope — `{ type: "solve", id, puzzle, options }` in,
`{ type: "result", id, ok, answer }` out — so the same shape can cross a `postMessage`, a
`fetch`, or a function call. `handle()` in `ricochet-robots-solver/protocol` is that handler if
you want to mount it somewhere else.

## Engines

| Engine | Scope | Optimality |
| --- | --- | --- |
| `astar-slides` | anything, mirrors and four-robot boards included | proven optimal |
| `naive-bfs` | anything | proven optimal, and slow |

`astar-slides` is the default: A* with a lower bound taken from a relaxation where a robot may
stop anywhere along its slide. On `mirror-pair-north-1-1-r4` that is 1,566 states against the
reference search's 97,959, same depth.

### In Node

`ricochet-robots-solver/node` adds the engines that run as their own program — Kevin Cox's
solver, lireer's, fogleman's, DriftingDroids — loaded from `ricochet-robots-adapters`. A browser
cannot start them, so they are a separate entry point rather than part of the browser build.

```ts
import { solveAnywhere, nodeSolvers } from "ricochet-robots-solver/node";

const answer = await solveAnywhere("kevincox-wasm", puzzle);
answer.solver; // { name: "kevincox-wasm", author: "Kevin Cox", licence: "Apache-2.0", … }
```

`solveWith(name, puzzle)` runs one engine directly, which is how you compare them.
`complete: false` means the engine found an answer but does not prove it is the shortest —
the portfolio never upgrades that into a claim.

## Credits

The engines are not mine. Each one is credited in `CREDITS.md` by name, licence and upstream
link, and the answer names the engine that produced it.

Ricochet Robots was designed by Alex Randolph and is published by Ravensburger and Hans im
Glück, in English by Rio Grande Games. This package is unofficial and unaffiliated with them;
the name and the game are theirs. It exists because the game is worth the trouble.

## Status

Version 0.1.0. Two engines so far — Kevin Cox's WebAssembly solver and a plain breadth-first
search — and the interfaces are shaped for more: a new engine is a module plus an entry in
`src/catalogue.ts`.
