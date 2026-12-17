import { expect, test } from "@playwright/test";

test("la portada ofrece crear cuenta", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("gente real");
  await expect(page.getByRole("link", { name: "Crear cuenta" }).first()).toBeVisible();
});

test("un visitante puede explorar y se le invita a crear la primera comunidad", async ({ page }) => {
  await page.goto("/comunidades");
  await expect(page.getByRole("heading", { name: "Explorar" })).toBeVisible();
  // Con la base sin datos de ejemplo no hay comunidades: se muestra el estado vacío, no un error.
  await expect(page.getByText("Algo salió mal")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Crear/ }).first()).toBeVisible();
});

test("la ruta inexistente conserva la navegación", async ({ page }) => {
  await page.goto("/no-existe");
  await expect(page.getByText("Esta página no existe")).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Principal" })).toBeVisible();
});

test("el panel no es visible sin sesión", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByText("Esta página no existe")).toBeVisible();
});

test("en móvil no hay desbordamiento horizontal", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  for (const url of ["/", "/comunidades", "/registro", "/privacidad"]) {
    await page.goto(url);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), url).toBeLessThanOrEqual(0);
  }
});
