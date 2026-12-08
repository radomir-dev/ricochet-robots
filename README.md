# ricochet-robots

Everything I build around [Ricochet Robots](https://boardgamegeek.com/boardgame/51/ricochet-robots), in one
place: a solver portfolio, a benchmark that checks it, a decoder that turns a photograph of the board into a
puzzle, and the pieces they share.

**[radomir.dev/ricochet-robots](https://radomir.dev/ricochet-robots/)** — the page.

```sh
npm install
npm test
```

## Development

Two dev servers, on ports of their own so they cannot collide with another project:

1. `npm run dev:vision` — the photo app at <http://localhost:5183>, with its API on 5185. `PORT=…` and `VITE_PORT=…` move them.
2. `npm run dev:solver` — the solver page at <http://localhost:5184>.

Both read the packages from `src`, so editing `packages/core` or `packages/board` hot-reloads. Only `packages/solver`'s worker and the apps' own builds need a `vite` restart.

Nothing is deployed on save; pushing to `main` builds the site.

## Packages

| Path | Name | What it is |
| --- | --- | --- |
| `packages/core` | `ricochet-robots-core` | The puzzle format, the rules, and a referee that replays a solution |
| `packages/board` | `ricochet-robots-board` | The board as DOM, and a player that animates a solution |
| `packages/adapters` | `ricochet-robots-adapters` | External engines behind one JSON protocol, with their credits |
| `packages/solver` | `ricochet-robots-solver` | The portfolio: pick an engine, run it, verify its answer |
| `packages/bench` | `ricochet-robots-bench` | The harness that runs every engine over the same boards |

## Apps

| Path | What it is |
| --- | --- |
| `apps/vision` | Photograph to puzzle: detects robots, walls, mirrors and the target |
| `apps/solver-site` | The solver in a browser, in a worker |
| `apps/home` | The landing page |

## Sharing rules

1. A library never owns a page; a page is an app.
2. Rules live in `core` once, and nothing re-implements them.
3. An engine that comes from someone else keeps its author and licence, and the answer carries them.
4. Third-party source is cloned and pinned by a script, not committed.

## Credits

Ricochet Robots was designed by **Alex Randolph** and is published by **Ravensburger** and **Hans im Glück**,
in English by **Rio Grande Games**. This project is unofficial and unaffiliated with them. Each engine is
credited by name and licence in the package that runs it, and in the answer it produces.
