# Credits

## The game

Ricochet Robots was designed by **Alex Randolph**. It is published by **Ravensburger** and
**Hans im Glück**, and in English by **Rio Grande Games**. The game, its name and its artwork
belong to them. This project is unofficial and unaffiliated with any of them.

## Engines

### External engines

Nothing from these is copied into this repository. Each is a package dependency or a program
built from its own repository, and the answer names the engine and its author:

- **kevincox-wasm** — Kevin Cox, Apache-2.0, from the `ricochetrobots` package he publishes
  (<https://gitlab.com/kevincox/ricochetrobots>).
- **lireer** — lireer, no licence stated, built from
  <https://github.com/lireer/ricochet-robot-solver>.
- **fogleman** — Michael Fogleman, no licence stated, built from
  <https://github.com/fogleman/Ricochet>.
- **driftingdroids** — smack42, GPL-3.0, built from
  <https://github.com/smack42/DriftingDroids>.

### astar-slides

- Author: **Radomir**
- Licence: **MIT**
- Written for this package: A* over robot arrangements, with a lower bound from stop-anywhere
  slides. It covers what the wasm engine cannot represent, including four-robot full boards.

### naive-bfs

- Author: **Radomir**
- Licence: **MIT**
- Written for this package: breadth-first search over robot arrangements, used as the
  reference answer that the other engines are checked against.

## Rules engine

`src/rules.ts` and `src/referee.ts` are part of this package. They exist so that no engine is
its own judge: a move list is replayed against the board, and every slide must be the maximal
one the rules allow.

## Corrections

If a credit here is wrong, missing or incomplete, it is a bug and worth reporting.
