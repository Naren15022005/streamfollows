import { useSyncExternalStore } from "react";
import { KEYS } from "./theme-keys";

// Los valores de color viven en globals.css; aquí solo lo necesario para mostrar la vista previa.
export const THEMES = [
  { id: "claro", name: "Clásico", group: "pastel", swatch: ["#f2f3f6", "#ffffff", "#1f4fd8", "#0f1419"] },
  { id: "lavanda", name: "Lavanda", group: "pastel", swatch: ["#f1eefa", "#ffffff", "#6244c9", "#1e1b2e"] },
  { id: "menta", name: "Menta", group: "pastel", swatch: ["#ecf5f0", "#ffffff", "#1f7a57", "#112019"] },
  { id: "durazno", name: "Durazno", group: "pastel", swatch: ["#faefe8", "#ffffff", "#bf5128", "#2a1a14"] },
  { id: "cielo", name: "Cielo", group: "pastel", swatch: ["#ebf3fa", "#ffffff", "#1a6cb0", "#0f1c2a"] },
  { id: "rosa", name: "Rosa", group: "pastel", swatch: ["#fbeef3", "#ffffff", "#b23766", "#2a1520"] },
  { id: "arena", name: "Arena", group: "pastel", swatch: ["#f7f1e2", "#ffffff", "#876200", "#261f0f"] },
  { id: "niebla", name: "Niebla", group: "gris", swatch: ["#eceef0", "#ffffff", "#3d4a5c", "#15181c"] },
  { id: "pizarra", name: "Pizarra", group: "gris", swatch: ["#dfe3e8", "#f1f3f5", "#33475f", "#14181d"] },
  { id: "piedra", name: "Piedra", group: "gris", swatch: ["#e8e6e2", "#f6f5f3", "#5b5247", "#1c1a17"] },
  { id: "medianoche", name: "Medianoche", group: "oscuro", swatch: ["#0e1320", "#151b2b", "#8eb0ff", "#e6eaf4"] },
  { id: "grafito", name: "Grafito", group: "oscuro", swatch: ["#111214", "#191a1c", "#b9c2d6", "#ebecee"] },
  { id: "ciruela", name: "Ciruela", group: "oscuro", swatch: ["#15111d", "#1c1727", "#c3a8ff", "#ebe6f5"] },
  { id: "bosque", name: "Bosque", group: "oscuro", swatch: ["#0f1714", "#15201b", "#8fd9b6", "#e4efe9"] },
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
