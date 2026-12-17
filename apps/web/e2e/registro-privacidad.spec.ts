import { expect, test } from "@playwright/test";

// Prueba LOCAL. La web corre en http://localhost:3100 con NEXT_PUBLIC_SUPABASE_URL
// apuntando al dominio falso. Toda petición a otro host se aborta.
const FAKE_SUPABASE = "https://fake-project.invalid";
const APP = "http://localhost:3100";

test("el alta envía privacy_version y el aviso de privacidad enlaza a /privacidad", async ({ page }) => {
  // 1) Guarda: el entorno de la prueba debe apuntar al dominio falso, nunca a un proyecto real.
  const envUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  if (!envUrl) throw new Error("NEXT_PUBLIC_SUPABASE_URL vacío: no se ejecuta la prueba");
  if (envUrl !== FAKE_SUPABASE) throw new Error(`NEXT_PUBLIC_SUPABASE_URL debe ser ${FAKE_SUPABASE}, no ${envUrl}`);

  // 2) Intercepta TODO. Solo se responde a la app local y al dominio falso; el resto se aborta.
  const hosts = new Set<string>();
  let signupBody: { data?: Record<string, string> } | null = null;
  await page.route("**/*", async (route) => {
    const url = new URL(route.request().url());
    hosts.add(url.origin);
    if (url.origin === APP) return route.continue();
    if (url.origin === FAKE_SUPABASE) {
      if (url.pathname.includes("/auth/v1/signup") && route.request().method() === "POST") {
        signupBody = route.request().postDataJSON();
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ user: { id: "00000000-0000-0000-0000-000000000000" }, session: null }) });
      }
      return route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
    }
    return route.abort();
  });

  await page.goto(`${APP}/registro`);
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
  expect(signupBody!.data).toMatchObject({ username: "prueba_local", display_name: "Prueba Local", privacy_version: "2026-12-14" });

  // 3) Ninguna petición llegó a un host distinto de la app local o del dominio falso.
  const foreign = [...hosts].filter((h) => h !== APP && h !== FAKE_SUPABASE);
  console.log("hosts contactados:", [...hosts].join(", "));
  expect(foreign, "hubo peticiones a hosts externos").toEqual([]);
});
