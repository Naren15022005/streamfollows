import { describe, expect, it } from "vitest";
import { formatPoints } from "./points";

describe("puntos", () => {
  it("muestra milésimas como puntos", () => {
    expect(formatPoints(12)).toBe("0,012");
    expect(formatPoints(-50)).toBe("-0,050");
  });
});
