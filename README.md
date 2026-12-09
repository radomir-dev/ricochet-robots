# ricochet-robots

Everything I build around [Ricochet Robots](https://boardgamegeek.com/boardgame/51/ricochet-robots), in one
repository: a decoder that turns a photograph of the board into a puzzle and solves it, a benchmark that
checks the engines against each other, and the pieces they share.

**[radomir.dev/ricochet-robots](https://radomir.dev/ricochet-robots/)** — the page. `/vision/` is the photo reader.

```sh
npm install
npm test
```

## Development

`npm run dev` starts the app at <http://localhost:5183> with its API on 5185; `PORT` and `VITE_PORT` move them.
`npm run review` opens the recognition review page. Everything is read from `src` through Vite, so an edit
hot-reloads.

| Command | What it does |
| --- | --- |
| `npm run dev` | the app and its API |
| `npm run build` | the static site in `dist/`, samples included |
| `npm test` | the whole suite, board tests in jsdom and the rest in node |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run bench` | the benchmark over the corpus |
| `npm run vision` | the photo CLI: `recognise`, `solve`, `depths`, `rectify` |

## Layout

| Path | What it is |
| --- | --- |
| `src/core` | The puzzle format, the rules, and a referee that replays a solution |
| `src/board` | The board as DOM, and a player that animates a solution |
| `src/adapters` | External engines behind one JSON protocol, with their credits |
| `src/bench` | The harness that runs every engine over the same boards |
| `src/vision` | Photograph to puzzle: detection, recognition, the page, its dev server and CLI |
| `src/home` | The landing page |
| `src/router.ts` | Picks the page for the current path; one shell per route for Pages |

`engines/` holds the external engine sources and their build scripts, `corpus/` the boards the benchmark
runs, and `samples/` the photographed games. The published page needs a real `index.html` at each route,
because GitHub Pages has no rewrites; the router then renders the matching page.

## Releasing

Every push to `main` is a semantic release: `feat` bumps the minor, `fix` the patch, a breaking change the
major. A release tags the commit, writes the notes on GitHub and deploys the site; a commit that produces no
release deploys nothing.

## Sharing rules

1. Rules live in `src/core` once, and nothing re-implements them.
2. An engine that comes from someone else keeps its author and licence, and the answer carries them.
3. Third-party source is cloned and pinned by a script, not committed.

## Credits

Ricochet Robots was designed by **Alex Randolph** and is published by **Ravensburger** and **Hans im Glück**,
in English by **Rio Grande Games**. This project is unofficial and unaffiliated with them. Each engine is
credited by name and licence in the code that runs it, and in the answer it produces.
