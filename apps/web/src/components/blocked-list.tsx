"use client";

import { useState } from "react";
import { useQuery } from "@/lib/social";
import { actions } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { FormError } from "./ui";

type Row = { user: { id: string; username: string } | null };

export function BlockedList() {
  const [error, setError] = useState<string | null>(null);
  const { data, reload } = useQuery<Row[]>("blocks", () => supabase().from("blocks").select("user:profiles!blocks_blocked_id_fkey(id,username)"));
  if (!data?.length) return null;

  return (
    <section className="card p-4">
      <h2 className="text-sm font-semibold">Cuentas bloqueadas</h2>
      <ul className="mt-3 space-y-2">
        {data.map(({ user }) => user && (
          <li key={user.id} className="flex items-center justify-between text-sm">
            @{user.username}
            <button type="button" className="btn h-8" onClick={async () => { setError(await actions.toggleBlock(user.id)); reload(); }}>Desbloquear</button>
          </li>
        ))}
      </ul>
      <FormError error={error} />
    </section>
  );
}
