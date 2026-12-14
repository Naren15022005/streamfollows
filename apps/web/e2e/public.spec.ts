import { expect, test } from "@playwright/test";

test("la portada ofrece crear cuenta", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("en solitario");
  await expect(page.getByRole("link", { name: "Crear cuenta" }).first()).toBeVisible();
});

test("un visitante ve comunidades y publicaciones, y se le invita a entrar", async ({ page }) => {
  await page.goto("/comunidades");
  await page.locator('main a[href^="/c/"]').first().click();
  await expect(page.locator("article").first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Entra para apoyar/ }).first()).toHaveAttribute("href", "/entrar");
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
