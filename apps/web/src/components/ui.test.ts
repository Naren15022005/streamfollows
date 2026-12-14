import { describe, expect, it } from "vitest";
import { hue, timeAgo } from "./ui";

describe("utilidades de interfaz", () => {
  it("el tono es estable y está en rango", () => {
    expect(hue("Ana")).toBe(hue("Ana"));
    expect(hue("Ana")).toBeGreaterThanOrEqual(0);
    expect(hue("Ana")).toBeLessThan(360);
  });

  it("resume el tiempo transcurrido", () => {
    expect(timeAgo(Date.now())).toBe("1 min");
    expect(timeAgo(Date.now() - 3 * 3_600_000)).toBe("3 h");
    expect(timeAgo(Date.now() - 2 * 86_400_000)).toBe("2 d");
  });
});
