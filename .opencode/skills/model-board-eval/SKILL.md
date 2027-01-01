---
name: model-board-eval
description: Measure how well a vision model reads a Ricochet Robots board from a photo, against the photos verified by the user in the review page. Use when asked how good a model is at recognising boards, to run the board recognition benchmark, or to compare models on board reading.
---

# Model board recognition eval

Scores a model's board reading against the photos verified in the review page (`review-notes.json`).
The model sees only the straightened board with a labelled grid, not the raw photo.

1. Prepare the set. `npx tsx src/vision/tools/model-eval.ts prepare <dir>` writes, per verified photo:
   `<photo>.png` (grid columns A–P, rows 1–16), `expected/<photo>.json` and the shared `prompt.md`.
   Expected answers come from `review-notes.json`: saved corners, robots, centre and quarters, with
   the recogniser filling any field the user did not override.
2. Ask the model. Give it `prompt.md` and one `<photo>.png`, one photo per call (do not batch
   photos into one prompt). Save its JSON reply verbatim as `<dir>/answers/<photo>.json`.
   Parallel `observer` subagents with vision work; ask each for JSON only.
3. Score. `npx tsx src/vision/tools/model-eval.ts score <dir>` prints hits/total and percentage per
   field: robots, centre symbol, quarter colours per slot, printed targets, vortex, plus hits one
   cell off (a counting slip).
4. Report the totals per field and the photos where the model and expected disagree; show the
   concrete cell/symbol difference for each disagreement.

Limits: quarters and targets in `expected` are recogniser output unless the user saved an override
in review, so agreements there measure model-versus-recogniser, not truth. Scores are only
meaningful when every verified photo has an answer file.
