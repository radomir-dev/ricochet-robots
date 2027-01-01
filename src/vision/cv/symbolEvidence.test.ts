import { describe, expect, it } from "vitest";
import { symbolAgreement, type CellColours, type SymbolCheck } from "./symbolEvidence";

function check(expected: SymbolCheck["expected"], share: number, hidden = false): SymbolCheck {
  const shares = { red: 0, yellow: 0, green: 0, blue: 0, black: 0, [expected]: share };
  return { expected, cell: { shares, hidden } satisfies CellColours };
}

describe("symbolAgreement", () => {
  it("is +1 when every symbol spot shows its colour", () => {
    expect(symbolAgreement([check("red", 0.08), check("green", 0.03)])).toBe(1);
  });

  it("is -1 when no symbol spot shows its colour", () => {
    expect(symbolAgreement([check("red", 0), check("blue", 0.002)])).toBe(-1);
  });

  it("ignores spots hidden by a piece instead of counting them against the quarter", () => {
    expect(symbolAgreement([check("red", 0.08), check("green", 0, true)])).toBe(1);
  });

  it("is neutral when every spot is hidden", () => {
    expect(symbolAgreement([check("red", 0, true), check("blue", 0, true)])).toBe(0);
  });
});
