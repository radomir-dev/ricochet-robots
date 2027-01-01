/**
 * The recogniser, as one pipeline: a photograph in, a board, its quarters and its targets out.
 *
 * Everything below is browser code — an ImageData in, plain objects out. The server that decodes
 * a file into pixels and the page that draws a photo on a canvas both call these, which is why
 * they are gathered here rather than imported one by one.
 */
export { detectBoardCorners, detectBoardCornerCandidates } from "./corners.js";
export { readBoard } from "./readBoard.js";
export { warp, type Point } from "./homography.js";
export { rectify } from "./rectify.js";
export { parseBoardWithQuarters, type ParsedBoard } from "./boardParser.js";
export { boardMirrors } from "./mirrorPath.js";
export { boardTargets, locateTarget, solverLink, type BoardTarget } from "./shareLink.js";
export { QUARTERS, quadrantSlot, rotateCell, type Quarter, type QuadrantSlot } from "./quarters.js";
export { QUARTER_TARGETS } from "./quarterTargets.js";
export { findRobots } from "./robotDetect.js";
export type { CenterSymbol } from "./centerSymbol.js";
