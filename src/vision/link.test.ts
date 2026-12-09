import { describe, expect, it } from "vitest";
import { legacyQuery, linkKey } from "./link";

describe("legacy links in the fragment", () => {
  it("turns a sample fragment into the query parameters", () => {
    const query = legacyQuery("#sample=2026-08-17_IMG_20260817_232701878_MP&v=10");
    expect(query?.get("sample")).toBe("2026-08-17_IMG_20260817_232701878_MP");
    expect(query?.get("robots")).toBeNull();
  });

  it("keeps a board and drops the photo bit", () => {
    const query = legacyQuery("#b=AbCdEfGhIjKlMnO&v=01");
    expect(query?.get("board")).toBe("AbCdEfGhIjKlMnO");
    expect(query?.get("robots")).toBe("4");
    expect(query?.get("sample")).toBeNull();
  });

  it("ignores a fragment that carries no link", () => {
    expect(legacyQuery("#section")).toBeNull();
    expect(legacyQuery("")).toBeNull();
  });
});

describe("link identity", () => {
  it("separates the same board with and without four robots", () => {
    const board = { sample: null, board: "abc", robots: false };
    expect(linkKey(board)).not.toBe(linkKey({ ...board, robots: true }));
  });

  it("is stable for the same link", () => {
    const link = { sample: "one", board: null, robots: true };
    expect(linkKey(link)).toBe(linkKey({ ...link }));
  });
});
