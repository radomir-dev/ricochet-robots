export interface VisionLink {
  sample: string | null;
  board: string | null;
  robots: boolean;
}

/** A stable identity for a link, so the same board is not opened twice. */
export function linkKey(link: VisionLink): string {
  return `${link.sample ?? ""}|${link.board ?? ""}|${Number(link.robots)}`;
}

/**
 * The first links lived in the fragment (`#sample=…&v=10`). They still resolve, once, into the
 * query parameters the page uses now.
 */
export function legacyQuery(hash: string): URLSearchParams | null {
  if (!hash.startsWith("#")) return null;
  const params = new URLSearchParams(hash.slice(1));
  const query = new URLSearchParams();
  const sample = params.get("sample");
  const board = params.get("b");
  const bits = params.get("v");
  if (sample) query.set("sample", sample);
  if (board) query.set("board", board);
  if (bits && /^[01]{2}$/.test(bits) && bits[1] === "1") query.set("robots", "4");
  return query.size ? query : null;
}
