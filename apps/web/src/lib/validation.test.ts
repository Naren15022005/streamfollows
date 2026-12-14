import { describe, expect, it } from "vitest";
import { errorMessage } from "./errors";
import { validateSignIn, validateSignUp } from "./validation";

const ok = { name: "Ana Pérez", username: "ana_p", email: "ana@example.com", password: "secreta123" };

describe("registro", () => {
  it("acepta datos correctos", () => expect(validateSignUp(ok)).toBeNull());

  it.each([
    [{ name: " a " }, "nombre"],
    [{ username: "ana p" }, "usuario"],
    [{ username: "ab" }, "usuario"],
    [{ email: "ana@example" }, "correo"],
    [{ password: "corta" }, "contraseña"],
    [{ password: "x".repeat(73) }, "contraseña"],
  ])("rechaza %o", (patch, word) => expect(validateSignUp({ ...ok, ...patch })).toContain(word));
});

describe("inicio de sesión", () => {
  it("exige correo válido y contraseña", () => {
    expect(validateSignIn("mal", "x")).toContain("correo");
    expect(validateSignIn("a@b.co", "")).toContain("contraseña");
    expect(validateSignIn("a@b.co", "x")).toBeNull();
  });
});

describe("mensajes de error", () => {
  it("traduce por código o por mensaje", () => {
    expect(errorMessage({ message: "x", code: "invalid_credentials" })).toContain("incorrectos");
    expect(errorMessage({ message: "already_reported", code: "P0001" })).toContain("Ya reportaste");
    expect(errorMessage({ message: "boom" })).toContain("Algo salió mal");
  });
});
