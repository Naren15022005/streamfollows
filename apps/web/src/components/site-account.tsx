"use client";

import Link from "@/components/link";
import { useSyncExternalStore } from "react";

const noop = () => () => {};
// Basta saber si hay sesión guardada; no hace falta cargar el cliente de datos.
const hasSession = () => {
  try {
    return Object.keys(localStorage).some((k) => k.startsWith("sb-") && k.endsWith("-auth-token"));
  } catch {
    return false;
  }
};

/** Verdadero si hay una sesión guardada en este navegador. */
export const useHasSession = () => useSyncExternalStore(noop, hasSession, () => false);

export function SiteAccount() {
  const signedIn = useHasSession();
  return signedIn ? (
    <Link href="/inicio" className="btn">Ir a la app</Link>
  ) : (
    <div className="flex gap-1 sm:gap-2">
      <Link href="/entrar" className="btn border-transparent">Entrar</Link>
      <Link href="/registro" className="btn">Crear cuenta</Link>
    </div>
  );
}
