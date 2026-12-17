import { describe, expect, it } from "vitest";
import { secondsLeft } from "./support";

describe("abrir antes de apoyar", () => {
  it("exige abrir el enlace y esperar 20 s", () => {
    expect(secondsLeft(undefined, 1000)).toBeNull();
    expect(secondsLeft(1000, 1000)).toBe(20);
    expect(secondsLeft(1000, 16_000)).toBe(5);
    expect(secondsLeft(1000, 60_000)).toBe(0);
  });
});
