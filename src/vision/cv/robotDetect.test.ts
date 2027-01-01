import { describe, expect, it } from "vitest";
import { findRobots } from "./robotDetect";

const SIZE = 16;

type RGB = [number, number, number];
type Patch = { x: number; y: number; rgb: RGB; box?: [number, number, number, number] };

const RED: RGB = [220, 30, 30];
const YELLOW: RGB = [230, 220, 30];
const GREEN: RGB = [30, 200, 40];
const BLUE: RGB = [60, 90, 220];

/** A pale board with rectangles painted into cells, given as fractions of the cell. */
function board(shade: number, patches: Patch[] = []): ImageData {
  const pixels = SIZE * 24;
  const data = new Uint8ClampedArray(pixels * pixels * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = shade;
    data[i + 1] = shade;
    data[i + 2] = shade;
    data[i + 3] = 255;
  }
  for (const patch of patches) {
    const cell = pixels / SIZE;
    const [fx0, fy0, fx1, fy1] = patch.box ?? [0.2, 0.2, 0.8, 0.8];
    const x0 = Math.round(patch.x * cell + cell * fx0);
    const x1 = Math.round(patch.x * cell + cell * fx1);
    const y0 = Math.round(patch.y * cell + cell * fy0);
    const y1 = Math.round(patch.y * cell + cell * fy1);
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const at = (y * pixels + x) * 4;
        data[at] = patch.rgb[0];
        data[at + 1] = patch.rgb[1];
        data[at + 2] = patch.rgb[2];
      }
    }
  }
  return { width: pixels, height: pixels, data, colorSpace: "srgb" } as ImageData;
}

function withColours(extra: Patch[]): Patch[] {
  return [
    { x: 0, y: 0, rgb: RED },
    { x: 2, y: 0, rgb: YELLOW },
    { x: 4, y: 0, rgb: GREEN },
    { x: 6, y: 0, rgb: BLUE },
    ...extra,
  ];
}

describe("findRobots dark colour fallback", () => {
  it("takes a dark cell as the black robot", () => {
    const robots = findRobots(board(225, withColours([{ x: 4, y: 9, rgb: [18, 18, 18] }])));
    expect(robots.black).toEqual({ x: 4, y: 9 });
  });

  it("still finds a piece that never gets fully dark", () => {
    const robots = findRobots(board(225, withColours([{ x: 7, y: 0, rgb: [62, 62, 62] }])));
    expect(robots.black).toEqual({ x: 7, y: 0 });
  });

  it("leaves black empty when nothing stands out", () => {
    const robots = findRobots(board(225, withColours([{ x: 2, y: 2, rgb: [190, 190, 190] }])));
    expect(robots.black).toBeNull();
  });

  it("takes a dark cell as the blue robot when its colour is lost", () => {
    const robots = findRobots(
      board(225, [
        { x: 0, y: 0, rgb: RED },
        { x: 2, y: 0, rgb: YELLOW },
        { x: 4, y: 0, rgb: GREEN },
        { x: 6, y: 0, rgb: [15, 15, 15], box: [0.22, 0.22, 0.5, 0.78] },
        { x: 9, y: 5, rgb: [8, 8, 20] },
      ]),
    );
    expect(robots.black).toEqual({ x: 6, y: 0 });
    expect(robots.blue).toEqual({ x: 9, y: 5 });
  });

  it("guesses nothing when both black and blue are missing", () => {
    const robots = findRobots(
      board(225, [
        { x: 0, y: 0, rgb: RED },
        { x: 2, y: 0, rgb: YELLOW },
        { x: 4, y: 0, rgb: GREEN },
        { x: 9, y: 5, rgb: [8, 8, 20] },
      ]),
    );
    expect(robots.black).toBeNull();
    expect(robots.blue).toBeNull();
  });

  it("guesses nothing when a bright colour robot is missing", () => {
    const robots = findRobots(
      board(225, [
        { x: 2, y: 0, rgb: YELLOW },
        { x: 4, y: 0, rgb: GREEN },
        { x: 6, y: 0, rgb: BLUE },
        { x: 9, y: 5, rgb: [18, 18, 18] },
      ]),
    );
    expect(robots.black).toBeNull();
    expect(robots.blue).toEqual({ x: 6, y: 0 });
  });

  it("takes a dark cell as the green robot when its colour is lost", () => {
    const robots = findRobots(
      board(225, [
        { x: 0, y: 0, rgb: RED },
        { x: 2, y: 0, rgb: YELLOW },
        { x: 6, y: 0, rgb: BLUE },
        { x: 8, y: 0, rgb: [15, 15, 15], box: [0.22, 0.22, 0.5, 0.78] },
        { x: 11, y: 10, rgb: [6, 7, 6] },
      ]),
    );
    expect(robots.green).toEqual({ x: 11, y: 10 });
  });

  it("takes a silver grey robot as black", () => {
    const robots = findRobots(board(225, withColours([{ x: 4, y: 9, rgb: [140, 142, 139] }])));
    expect(robots.black).toEqual({ x: 4, y: 9 });
  });

  it("finds a dark blue robot below the value floor of the colour classifier", () => {
    const robots = findRobots(
      board(225, [
        { x: 0, y: 0, rgb: RED },
        { x: 2, y: 0, rgb: YELLOW },
        { x: 4, y: 0, rgb: GREEN },
        { x: 9, y: 5, rgb: [25, 30, 48] },
      ]),
    );
    expect(robots.blue).toEqual({ x: 9, y: 5 });
  });

  it("does not take a small printed dark mark for a black robot", () => {
    const robots = findRobots(
      board(225, withColours([{ x: 4, y: 9, rgb: [20, 25, 32], box: [0.28, 0.35, 0.6, 0.68] }])),
    );
    expect(robots.black).toBeNull();
  });

  it("splits two uncoloured dark pieces between blue and black", () => {
    const robots = findRobots(
      board(225, [
        { x: 0, y: 0, rgb: RED },
        { x: 2, y: 0, rgb: YELLOW },
        { x: 4, y: 0, rgb: GREEN },
        { x: 4, y: 9, rgb: [22, 24, 30] },
        { x: 11, y: 10, rgb: [6, 7, 6] },
      ]),
    );
    expect(robots.blue).toEqual({ x: 11, y: 10 });
    expect(robots.black).toEqual({ x: 4, y: 9 });
  });
});
