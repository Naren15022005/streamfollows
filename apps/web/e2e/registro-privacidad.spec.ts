import { expect, test } from "@playwright/test";

// Prueba LOCAL: la web corre en http://localhost:3100 y Supabase se intercepta.
// Nada sale a la red: las peticiones al dominio falso se responden aquí mismo.
const FAKE_SUPABASE = "https://fake-project.invalid";

test("el alta envía privacy_version y el aviso de privacidad enlaza a /privacidad", async ({ page }) => {
  let signupBody: { data?: Record<string, string>; email?: string } | null = null;

  await page.route(`${FAKE_SUPABASE}/**`, async (route) => {
    const req = route.request();
    if (req.url().includes("/auth/v1/signup") && req.method() === "POST") {
      signupBody = req.postDataJSON();
      // Sin sesión: la app muestra "Revisa tu correo".
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: { id: "00000000-0000-0000-0000-000000000000" }, session: null }) });
    }
    return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
  });

  await page.goto("http://localhost:3100/registro");
  await expect(page.getByRole("heading", { name: "Crea tu cuenta" })).toBeVisible();

  const link = page.getByRole("link", { name: "política de privacidad" });
  await expect(link).toHaveAttribute("href", "/privacidad");

  await page.getByLabel("Nombre").fill("Prueba Local");
  await page.getByLabel("Usuario").fill("prueba_local");
  await page.getByLabel("Correo").fill("prueba@example.com");
  await page.getByLabel("Contraseña").fill("secreta123");
  await page.getByRole("button", { name: "Crear cuenta" }).click();

  await expect(page.getByRole("heading", { name: "Revisa tu correo" })).toBeVisible();
  expect(signupBody, "no llegó la petición de signUp").not.toBeNull();
  expect(signupBody!.data).toMatchObject({
    username: "prueba_local",
    display_name: "Prueba Local",
    privacy_version: "2026-12-14",
  });
});
