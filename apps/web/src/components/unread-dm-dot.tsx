"use client";

import { usePathname } from "next/navigation";
import { useQuery, useRealtime } from "@/lib/social";
import { useDb } from "@/lib/store";
import { supabase } from "@/lib/supabase";

/** Cantidad de mensajes sin leer sobre el icono de mensajes. */
export function UnreadDmDot() {
  const { meId } = useDb();
  const pathname = usePathname();
  const { data, reload } = useQuery<number>(meId ? `dm-unread:${meId}:${pathname}` : null, () => supabase().rpc("unread_dm_count"));
  useRealtime("direct_messages", meId ? "*" : null, reload);
  const count = Number(data ?? 0);
  return count > 0 ? (
    <span className="absolute -right-2 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-semibold leading-none text-on-accent ring-2 ring-bg">
      {count > 9 ? "9+" : count}
      <span className="sr-only"> mensajes sin leer</span>
    </span>
  ) : null;
}
