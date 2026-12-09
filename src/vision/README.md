# Ricochet Robots Vision

A photo of the board becomes a board, and the board becomes the shortest route. The recognition
and the solving both run in the browser on the published page; `src/vision/server/` answers the same
requests in development, and adds the review page.

## Command line

```sh
npm run vision -- recognise samples/board-games/2022-05-31_image.png   # the board, as json with --json
npm run vision -- rectify samples/board-games --out samples/rectified --format webp   # the board alone
npm run vision -- solve samples/board-games/2022-05-31_image.png       # the moves
npm run vision -- solve board.json                                     # the same, from a saved board
npm run vision -- depths samples/board-games                           # name, depth, robot count
```

`recognise` prints the board it read; `solve` accepts either a photo or one of those boards, so a
board can be checked by hand and then solved as often as wanted. Solving goes through Kevin Cox's
engine, including four-robot boards, where the spare robot stands in the sealed centre 2 by 2.

`rectify` finds the four edges of the board, straightens them into a square image and writes it
beside the photo (`-rectified.png`) or into the folder `--out` names. A photo whose edges cannot
be found is reported and skipped rather than written as a guess.

## Sample depths

The samples in the picker are grouped by how many moves they take. Those numbers are measured,
not guessed, and live in `src/vision/samples.ts`; regenerate them with the `depths` command above.
