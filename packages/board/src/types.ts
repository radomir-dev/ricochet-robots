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
  /** bit x of hWalls[row]: wall above cell (x, row); 17 rows. */
  hWalls: ArrayLike<number>;
  /** bit y of vWalls[col]: wall left of cell (col, y); 17 columns. */
  vWalls: ArrayLike<number>;
  robots: Record<RobotColor, Cell | null>;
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
    return position !== null && position.x === cell.x && position.y === cell.y;
  });
}

export type QuadrantSlot = 0 | 1 | 2 | 3;

export function quadrantSlot(x: number, y: number, size: number = SIZE): QuadrantSlot {
  const right = x >= size / 2;
  const bottom = y >= size / 2;
  if (!bottom) return right ? 1 : 0;
  return right ? 2 : 3;
}
