"use client";

import { useQuery, useRealtime } from "@/lib/social";
import { useDb } from "@/lib/store";
import { supabase } from "@/lib/supabase";

/** Punto sobre el icono cuando hay notificaciones sin leer. */
export function UnreadDot({ pathname }: { pathname: string }) {
  const { meId } = useDb();
  const { data, reload } = useQuery<{ id: string }[]>(meId ? `unread:${meId}:${pathname}` : null, () =>
    supabase().from("notifications").select("id").is("read_at", null).limit(1),
  );
  useRealtime("notifications", meId ? `user_id=eq.${meId}` : null, reload);
  return data?.length && pathname !== "/notificaciones" ? (
    <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-accent ring-2 ring-bg">
      <span className="sr-only">Hay notificaciones nuevas</span>
    </span>
  ) : null;
}
