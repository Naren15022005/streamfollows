import { useEffect, useSyncExternalStore, type RefObject } from "react";
import { supabase } from "./supabase";

/**
 * Una «carga» del muro «Para ti»: la semilla mezcla el orden y `since` evita que lo que se marca
 * como visto mientras se baja desordene las páginas siguientes. Se mantiene al volver atrás y
 * cambia al recargar o refrescar.
 */
export type FeedRun = { seed: number; since: string; own?: Set<string> };

let run: FeedRun | null = null;
const listeners = new Set<() => void>();
const create = (): FeedRun => ({ seed: Math.floor(Math.random() * 2 ** 31), since: new Date().toISOString() });

export function refreshFeed() {
  run = create();
  listeners.forEach((l) => l());
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** Nulo en el servidor: la semilla solo existe en el navegador. */
export const useFeedRun = () => useSyncExternalStore(subscribe, () => (run ??= create()), () => null);

const sent = new Set<string>();

/** Anota las publicaciones que de verdad se ven (medio segundo en pantalla), en lotes. */
export function useMarkSeen(list: RefObject<HTMLElement | null>, enabled: boolean, ids: string) {
  useEffect(() => {
    const root = list.current;
    if (!enabled || !root) return;
    const queue: string[] = [];
    const timers = new Map<Element, ReturnType<typeof setTimeout>>();
    let pause: ReturnType<typeof setTimeout> | undefined;
    const flush = () => {
      clearTimeout(pause);
      // Si falla no pasa nada: solo afecta al orden.
      while (queue.length) void supabase().rpc("mark_seen", { p_posts: queue.splice(0, 50) }).then(() => {}, () => {});
    };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          // Una tarjeta más alta que la pantalla cuenta si ocupa la mitad de esta.
          const visible = e.intersectionRatio >= 0.5 || e.intersectionRect.height >= window.innerHeight * 0.5;
          if (!visible) {
            clearTimeout(timers.get(e.target));
            timers.delete(e.target);
          } else if (!timers.has(e.target)) {
            timers.set(e.target, setTimeout(() => {
              const id = (e.target as HTMLElement).dataset.post!;
              observer.unobserve(e.target);
              if (document.hidden || sent.has(id)) return;
              sent.add(id);
              queue.push(id);
              clearTimeout(pause);
              pause = setTimeout(flush, 1500);
            }, 500));
          }
        }
      },
      { threshold: [0, 0.25, 0.5, 0.75] },
    );
    root.querySelectorAll<HTMLElement>("[data-post]").forEach((el) => {
      if (!sent.has(el.dataset.post!)) observer.observe(el);
    });
    return () => {
      observer.disconnect();
      timers.forEach(clearTimeout);
      flush();
    };
  }, [list, enabled, ids]);
}
