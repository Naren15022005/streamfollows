import { useSyncExternalStore } from "react";

/** Publicación cuya ventana de comentarios está abierta. */
let open: string | null = null;
const listeners = new Set<() => void>();

export function openComments(id: string | null) {
  if (id === open) return;
  open = id;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useOpenComments = () => useSyncExternalStore(subscribe, () => open, () => null);
