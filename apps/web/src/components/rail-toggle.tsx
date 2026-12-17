"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Menu } from "lucide-react";

const KEY = "sf-rail";
const listeners = new Set<() => void>();
let value: boolean | null = null;
let timer: ReturnType<typeof setTimeout>;

function collapsed() {
  if (value === null) {
    try {
      value = localStorage.getItem(KEY) === "1";
    } catch {
      value = false;
    }
  }
  return value;
}

function set(next: boolean) {
  value = next;
  try {
    localStorage.setItem(KEY, next ? "1" : "0");
  } catch {}
  // La animación dura solo lo que el clic: ni al cargar ni al cambiar de página se mueve nada.
  document.documentElement.setAttribute("data-rail-animate", "");
  clearTimeout(timer);
  timer = setTimeout(() => document.documentElement.removeAttribute("data-rail-animate"), 400);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Si el menú está plegado. */
export const useRailCollapsed = () => useSyncExternalStore(subscribe, collapsed, () => false);

/** Nombre del sistema en la cabecera (pantallas anchas): abre y cierra el menú lateral. Se recuerda en este equipo. */
export function RailToggle() {
  const closed = useRailCollapsed();
  useEffect(() => {
    document.documentElement.toggleAttribute("data-rail-collapsed", closed);
  }, [closed]);

  return (
    <button type="button" aria-label={closed ? "Abrir menú" : "Cerrar menú"} aria-expanded={!closed} onClick={() => set(!closed)} className="hidden h-11 cursor-pointer items-center gap-4 pl-5 xl:flex">
      <Menu aria-hidden className="size-6" strokeWidth={1.75} />
      <span className="text-xl font-bold tracking-[-0.03em] text-ink">Stream Follows</span>
    </button>
  );
}
