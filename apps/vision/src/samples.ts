/**
 * How hard each sample photo is, measured by reading the board with the recogniser and solving it
 * with Kevin Cox's engine — four-robot boards included, since the spare can stand in the sealed
 * centre. Regenerate with:
 *
 *   npx tsx apps/vision/tools/cli.ts depths apps/vision/samples/board-games
 *
 * Keyed without the extension, so `.jpg`, `.jpeg` and `.png` all find the same entry.
 */
export const DEPTHS: Record<string, number> = {
  "2026-08-17_IMG_20260817_232701878_MP": 4,
  "2023-03-24_IMG_2447": 5,
  "2024-06-06_IMG_4970": 5,
  "2023-01-10_IMG_20230110_210547": 6,
  "2024-05-23_IMG_4887": 6,
  "2025-03-04_IMG_6591": 6,
  "2026-06-22_IMG_20260610_125211502": 6,
  "2024-06-06_IMG_4972": 7,
  "2026-06-22_IMG_20260610_125532206_1_": 7,
  "2026-09-03_IMG_0593": 7,
  "2022-12-27_IMG_20221228_000412_2": 8,
  "2023-01-06_IMG_20230106_231447": 8,
  "2023-02-03_IMG_20230203_222401_3": 8,
  "2023-06-18_IMG_2912": 8,
  "2023-12-15_IMG_20231216_000304": 8,
  "2024-02-17_1708200022241": 8,
  "2024-06-05_IMG_4965": 8,
  "2025-11-11_IMG_8565": 8,
  "2023-01-01_IMG_20230101_215843": 9,
  "2023-01-27_IMG_20230127_235804": 9,
  "2023-02-21_IMG_20230221_093354": 9,
  "2023-02-21_IMG_2276": 9,
  "2023-06-17_PXL_20230617_200321675": 9,
  "2024-12-02_IMG_20241202_190419": 9,
  "2023-02-01_IMG_2133": 10,
  "2023-03-24_IMG_2448": 10,
  "2023-06-30_IMG_3004": 10,
  "2023-12-15_IMG_20231215_234919": 10,
  "2025-11-23_IMG_20251123_210225052": 10,
  "2026-02-15_IMG_20260215_152948504": 10,
  "2026-02-17_IMG_9210": 10,
  "2026-06-22_IMG_9927": 10,
  "2022-05-31_image": 11,
  "2023-01-12_unnamed": 11,
  "2023-01-15_IMG_20230115_012853": 11,
  "2023-02-06_20230206_125553": 11,
  "2023-06-16_IMG_2901": 11,
  "2024-06-06_IMG_4971": 11,
  "2024-10-24_IMG_5899": 11,
  "2026-04-01_IMG_20260401_220327488_5": 11,
  "2026-05-08_IMG_9627": 11,
  "2023-12-05_image": 12,
  "2024-02-18_20240218_022206": 12,
  "2024-04-13_1713003595377": 12,
  "2025-02-23_2453": 12,
  "2025-03-11_IMG_20250311_171757016": 12,
  "2023-02-02_IMG_2131": 13,
  "2023-10-23_IMG_3570": 13,
  "2023-01-08_IMG_20230109_001708": 14,
  "2023-03-10_IMG_2381": 14,
  "2023-10-01_IMG_20231001_212459": 14,
  "2023-12-04_IMG_3789": 14,
  "2024-12-03_IMG_20241203_225337": 14,
  "2025-11-11_IMG_8564": 14,
  "2023-02-04_IMG_20230204_154133": 15,
  "2023-08-25_IMG_3291": 15,
  "2024-02-29_1709242168606": 15,
  "2026-03-28_IMG_20260328_125726256": 15,
  "2023-02-05_image": 17,
  "2023-10-05_IMG_3487": 18,
  "2025-02-03_IMG_6412": 18,
};

/** Boards with a robot off the table, so they exercise the spare-robot path. */
export const FOUR_ROBOTS = new Set([
  "2023-01-01_IMG_20230101_215843",
  "2023-01-08_IMG_20230109_001708",
  "2023-06-17_PXL_20230617_200321675",
  "2023-10-05_IMG_3487",
  "2023-12-15_IMG_20231216_000304",
  "2024-06-05_IMG_4965",
  "2024-12-03_IMG_20241203_225337",
]);

/** Boards the recogniser cannot read well enough to solve: the target's own robot is missing. */
export const UNRESOLVED = new Set([
  "2024-04-16_IMG_20240414_235121414_HDR_6",
  "2025-03-04_IMG_6593",
]);

export type Bucket = "short" | "mid" | "long" | "unresolved";

export const BUCKETS: Array<{ id: Bucket; title: string; note: string }> = [
  { id: "short", title: "Short", note: "7 moves or fewer" },
  { id: "mid", title: "Mid", note: "8 to 14 moves" },
  { id: "long", title: "Long", note: "15 moves or more" },
  { id: "unresolved", title: "Unresolved", note: "not solved yet" },
];

/** The file name without its folder or extension, which is how the depth table is keyed. */
export function stem(file: string): string {
  const name = file.split("/").pop() ?? file;
  return name.replace(/\.[^.]+$/, "");
}

export function bucketOf(file: string): Bucket {
  const key = stem(file);
  if (UNRESOLVED.has(key)) return "unresolved";
  const depth = DEPTHS[key];
  if (depth === undefined) return "unresolved";
  if (depth <= 7) return "short";
  if (depth <= 14) return "mid";
  return "long";
}
