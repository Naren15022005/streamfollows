import { defineConfig } from "@playwright/test";

// No hay entorno de pruebas: aquí solo van flujos públicos de lectura.
export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  use: {
    baseURL: process.env.BASE_URL ?? "https://streamfollows.vercel.app",
    channel: process.env.PW_CHANNEL ?? "msedge",
  },
});
