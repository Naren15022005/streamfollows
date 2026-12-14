"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage } from "./errors";
import { supabase } from "./supabase";

export const GAME_PLATFORMS = { pc: "PC", playstation: "PlayStation", xbox: "Xbox", switch: "Switch", mobile: "Móvil" } as const;
export const PLAY_TIMES = { morning: "Mañana", afternoon: "Tarde", night: "Noche", weekend: "Fin de semana" } as const;
export type GamePlatform = keyof typeof GAME_PLATFORMS;
export type PlayTime = keyof typeof PLAY_TIMES;
export type Game = { id: number; slug: string; name: string };

type Result = { data: unknown; error: { message: string; code?: string } | null };

/** Consulta con recarga. `key` identifica la consulta; null la desactiva. */
export function useQuery<T>(key: string | null, query: () => PromiseLike<Result>) {
  const [state, setState] = useState<{ key: string; data: T | null; error: string | null } | null>(null);
  const [version, setVersion] = useState(0);
  const latest = useRef(query);
  useEffect(() => {
    latest.current = query;
  });

  useEffect(() => {
    if (key === null) return;
    let live = true;
    Promise.resolve(latest.current())
      .then(({ data, error }) => {
        if (live) setState({ key, data: error ? null : (data as T), error: error ? errorMessage(error) : null });
      })
      .catch(() => {
        if (live) setState({ key, data: null, error: "Sin conexión con el servidor." });
      });
    return () => {
      live = false;
    };
  }, [key, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const current = state && state.key === key ? state : null;
  return { data: current?.data ?? null, error: current?.error ?? null, reload };
}

/** Ejecuta una escritura y devuelve el mensaje de error o null. */
export async function mutate(fn: string, args?: Record<string, unknown>) {
  try {
    const { error } = await supabase().rpc(fn, args);
    return error ? errorMessage(error) : null;
  } catch {
    return "Sin conexión con el servidor.";
  }
}

/** Avisa cuando llegan filas nuevas o cambian (Supabase Realtime). */
export function useRealtime(table: string, filter: string | null, onChange: () => void) {
  const handler = useRef(onChange);
  useEffect(() => {
    handler.current = onChange;
  });

  useEffect(() => {
    if (!filter) return;
    const sb = supabase();
    const channel = sb
      .channel(`${table}:${filter}:${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "*", schema: "public", table, filter }, () => handler.current())
      .subscribe();
    return () => {
      sb.removeChannel(channel);
    };
  }, [table, filter]);
}

export const useGames = () => useQuery<Game[]>("games", () => supabase().from("games").select("id,slug,name").order("name"));
