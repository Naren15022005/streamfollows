import { useSyncExternalStore } from "react";
import { KEYS } from "./theme-keys";

// Los valores de color viven en globals.css; aquí solo lo necesario para mostrar la vista previa.
export const THEMES = [
  { id: "claro", name: "Clásico", group: "pastel", swatch: ["#f2f3f6", "#ffffff", "#1f4fd8", "#0f1419"] },
  { id: "lavanda", name: "Lavanda", group: "pastel", swatch: ["#f3f1f8", "#ffffff", "#5b3fc4", "#1d1a2b"] },
  { id: "menta", name: "Menta", group: "pastel", swatch: ["#eff5f2", "#ffffff", "#1d6e51", "#14201b"] },
  { id: "durazno", name: "Durazno", group: "pastel", swatch: ["#f8f1ec", "#ffffff", "#a94a22", "#2b1d17"] },
  { id: "cielo", name: "Cielo", group: "pastel", swatch: ["#eef4f9", "#ffffff", "#1d63a6", "#101c28"] },
  { id: "rosa", name: "Rosa", group: "pastel", swatch: ["#f8f0f4", "#ffffff", "#a72f5d", "#2a1520"] },
  { id: "arena", name: "Arena", group: "pastel", swatch: ["#f5f0e4", "#ffffff", "#7d5b00", "#241d0e"] },
  { id: "niebla", name: "Niebla", group: "gris", swatch: ["#edeff2", "#ffffff", "#3a4a60", "#15191e"] },
  { id: "pizarra", name: "Pizarra", group: "gris", swatch: ["#e2e6eb", "#f1f3f5", "#2d4a6e", "#12171d"] },
  { id: "piedra", name: "Piedra", group: "gris", swatch: ["#e9e7e3", "#f6f5f3", "#5b4a36", "#1c1a17"] },
  { id: "medianoche", name: "Medianoche", group: "oscuro", swatch: ["#0b0f1a", "#131a2a", "#8fb0ff", "#e7ebf3"] },
  { id: "grafito", name: "Grafito", group: "oscuro", swatch: ["#0e0f11", "#17181b", "#c2cbdd", "#e9eaec"] },
  { id: "ciruela", name: "Ciruela", group: "oscuro", swatch: ["#120e18", "#19141f", "#b89cff", "#ece8f4"] },
  { id: "bosque", name: "Bosque", group: "oscuro", swatch: ["#0c1210", "#131c18", "#86d2ae", "#e5eee9"] },
] as const;

export type ThemeId = (typeof THEMES)[number]["id"] | "auto";
export type Prefs = { theme: ThemeId; text: "normal" | "large"; motion: "system" | "reduced" };

const DEFAULTS: Prefs = { theme: "claro", text: "normal", motion: "system" };
const EVENT = "sf-prefs";

/** «Automático» sigue el modo claro u oscuro del dispositivo. */
function resolve(theme: ThemeId) {
  return theme === "auto" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "medianoche" : "claro") : theme;
}

function read(): Prefs {
  try {
    const theme = localStorage.getItem(KEYS.theme) as ThemeId | null;
    return {
      theme: theme === "auto" || THEMES.some((t) => t.id === theme) ? (theme as ThemeId) : DEFAULTS.theme,
      text: localStorage.getItem(KEYS.text) === "large" ? "large" : "normal",
      motion: localStorage.getItem(KEYS.motion) === "reduced" ? "reduced" : "system",
    };
  } catch {
    return DEFAULTS;
  }
}

let cache: Prefs | null = null;
function snapshot() {
  const next = read();
  // useSyncExternalStore necesita el mismo objeto mientras nada cambie.
  if (!cache || JSON.stringify(cache) !== JSON.stringify(next)) cache = next;
  return cache;
}

function apply(p: Prefs) {
  const root = document.documentElement;
  root.dataset.theme = resolve(p.theme);
  if (p.text === "large") root.dataset.text = "large"; else delete root.dataset.text;
  if (p.motion === "reduced") root.dataset.motion = "reduced"; else delete root.dataset.motion;
}

export function setPref<K extends keyof Prefs>(key: K, value: Prefs[K]) {
  try {
    localStorage.setItem(KEYS[key], value);
  } catch {}
  apply(read());
  window.dispatchEvent(new Event(EVENT));
}

export function usePrefs(): Prefs {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener(EVENT, cb);
      return () => window.removeEventListener(EVENT, cb);
    },
    snapshot,
    () => DEFAULTS,
  );
}
