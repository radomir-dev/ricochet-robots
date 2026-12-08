export const SIZE = 16;

/** Vision's order, which its robot records and token art already use. */
export const ROBOT_COLORS = ["red", "yellow", "green", "blue", "black"] as const;
export type RobotColor = (typeof ROBOT_COLORS)[number];

export interface Cell {
  x: number;
  y: number;
}

/** What the board draws: walls as bit rows, and where each robot stands, if it is on the board. */
export interface Board {
  /** bit x of hWalls[row]: wall above cell (x, row); one row more than the board is tall. */
  hWalls: ArrayLike<number>;
  /** bit y of vWalls[col]: wall left of cell (col, y); one column more than the board is wide. */
  vWalls: ArrayLike<number>;
  /** Only the robots on the board; a colour set to null is drawn parked, if parking is on. */
  robots: Partial<Record<RobotColor, Cell | null>>;
}

/** The symbol printed in the middle of the board, which names the target colour. */
export interface CenterSymbol {
  color: RobotColor | "vortex";
  shape: string;
}

/** Just the part of a quarter the board needs: which colour it prints. */
export interface QuarterInfo {
  color?: string;
}

export function isCellTaken(robots: Board["robots"], except: RobotColor | null, cell: Cell): boolean {
  return ROBOT_COLORS.some((colour) => {
    if (colour === except) return false;
    const position = robots[colour];
    return Boolean(position) && position!.x === cell.x && position!.y === cell.y;
  });
}

export type QuadrantSlot = 0 | 1 | 2 | 3;

export function quadrantSlot(x: number, y: number, size: number = SIZE): QuadrantSlot {
  const right = x >= size / 2;
  const bottom = y >= size / 2;
  if (!bottom) return right ? 1 : 0;
  return right ? 2 : 3;
}
