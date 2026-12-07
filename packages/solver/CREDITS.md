# Credits

## The game

Ricochet Robots was designed by **Alex Randolph**. It is published by **Ravensburger** and
**Hans im Glück**, and in English by **Rio Grande Games**. The game, its name and its artwork
belong to them. This project is unofficial and unaffiliated with any of them.

## Engines

### kevincox

- Author: **Kevin Cox**
- Licence: **Apache-2.0**
- Upstream: <https://gitlab.com/kevincox/ricochetrobots>
- What came from it: the solver, compiled to WebAssembly, vendored in
  `src/solvers/kevincox/vendor/` with its licence. The compact board encoding it reads is
  adapted from the upstream source.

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
