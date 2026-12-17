"use client";

import { useSyncExternalStore } from "react";
import { useDb } from "./store";

const noop = () => () => {};
// Basta saber si hay sesión guardada mientras cargan los datos.
const stored = () => {
  try {
    return Object.keys(localStorage).some((k) => k.startsWith("sb-") && k.endsWith("-auth-token"));
  } catch {
    return false;
  }
};

/** null solo en el servidor; así la barra no cambia de ítems al cargar. */
export function useSignedIn() {
  const { ready, meId } = useDb();
  const hint = useSyncExternalStore<boolean | null>(noop, stored, () => null);
  return ready ? meId !== null : hint;
}
