import { describe, expect, it } from "vitest";
import { errorMessage } from "./errors";

describe("errorMessage", () => {
  it("explica el tope de altas de la base", () => {
    for (const message of ["Database error saving new user", "signups_busy", "ERROR: signups_paused"]) {
      expect(errorMessage({ message })).toContain("muchas solicitudes de registro");
    }
  });
  it("no confunde otros fallos", () => {
    expect(errorMessage({ message: "invalid_credentials" })).toBe("Correo o contraseña incorrectos.");
  });
});
