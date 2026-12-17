"use client";

import { useState } from "react";
import { mutate, useQuery } from "@/lib/social";
import { supabase } from "@/lib/supabase";
import { FormError } from "./ui";

export function AlertSettings({ userId }: { userId: string }) {
  const { data, reload } = useQuery<{ platform_alerts: boolean }[]>(`alerts:${userId}`, () =>
    supabase().from("alert_settings").select("platform_alerts").eq("user_id", userId),
  );
  const [error, setError] = useState<string | null>(null);

  return (
    <section className="card p-4">
      <h2 className="text-sm font-semibold">Alertas</h2>
      <label className="mt-2 flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          className="mt-1"
          disabled={!data}
          // Sin fila, las alertas están activadas.
          checked={data?.[0]?.platform_alerts ?? true}
          onChange={async (e) => {
            setError(await mutate("set_platform_alerts", { p_enabled: e.target.checked }));
            reload();
          }}
        />
        Avisarme cuando alguien publique en una red que yo también uso.
      </label>
      <FormError error={error} />
    </section>
  );
}
