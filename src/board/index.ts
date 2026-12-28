export { HtmlBoard } from "./htmlBoard.js";
export { SolutionPlayer, type MoveStep, type Solution, type RobotSurface } from "./solutionPlayer.js";
export {
  ROBOT_COLORS,
  SIZE,
  isCellTaken,
  quadrantSlot,
  type Board,
  type Cell,
  type CenterSymbol,
  type QuadrantSlot,
  type QuarterInfo,
  type RobotColor,
} from "./types.js";
export { ROBOT_COLORS_CSS } from "./boardPreview.js";
export { symbolDataUrl } from "./symbols.js";
export { boardOf, mountBoard, mountPuzzle, stepsOf, type MountedPuzzle } from "./puzzle.js";
