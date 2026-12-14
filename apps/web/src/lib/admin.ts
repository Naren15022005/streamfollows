"use client";

import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "./errors";
import { useDb } from "./store";
import { supabase } from "./supabase";

// Panel de administración. La autorización real la aplica la base de datos.

/** null mientras se comprueba. */
export function useIsAdmin() {
  const { ready, meId } = useDb();
  const [result, setResult] = useState<{ user: string; admin: boolean } | null>(null);

  useEffect(() => {
    if (!meId) return;
    let live = true;
    supabase()
      .rpc("is_admin")
      .then(({ data }) => live && setResult({ user: meId, admin: data === true }));
    return () => {
      live = false;
    };
  }, [meId]);

  if (!ready) return null;
  if (!meId) return false;
  return result?.user === meId ? result.admin : null;
}

/** Lee una RPC y permite recargarla tras una acción. */
export function useRpc<T>(fn: string, args?: Record<string, unknown>) {
  const key = JSON.stringify(args ?? {});
  const [state, setState] = useState<{ key: string; data: T | null; error: string | null } | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let live = true;
    supabase()
      .rpc(fn, JSON.parse(key))
      .then(({ data, error }) => {
        if (live) setState({ key, data: error ? null : (data as T), error: error ? errorMessage(error) : null });
      });
    return () => {
      live = false;
    };
  }, [fn, key, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const current = state?.key === key ? state : null;
  return { data: current?.data ?? null, error: current?.error ?? null, reload };
}

export async function call(fn: string, args: Record<string, unknown>) {
  const { error } = await supabase().rpc(fn, args);
  return error ? errorMessage(error) : null;
}

export const shortDate = (value: string | null) =>
  value ? new Date(value).toLocaleDateString("es", { day: "numeric", month: "short", year: "numeric" }) : "—";
