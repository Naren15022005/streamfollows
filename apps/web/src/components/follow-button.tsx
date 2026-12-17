"use client";

import { PendingLock } from "./pending";
import { useState } from "react";
import { mutate, useQuery } from "@/lib/social";
import { useDb } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { FormError } from "./ui";

export function FollowButton({ userId, onChange, compact }: { userId: string; onChange?: () => void; compact?: boolean }) {
  const { meId } = useDb();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { data, reload } = useQuery<{ followed_id: string }[]>(meId && meId !== userId ? `follows:${meId}` : null, () =>
    // Una sola consulta sirve a todos los botones de la pantalla.
    supabase().from("follows").select("followed_id").eq("follower_id", meId!).limit(1000),
  );

  if (!meId || meId === userId || !data) return null;
  const following = data.some((f) => f.followed_id === userId);

  return (
    <span className="inline-flex flex-col items-end">
      <PendingLock><button
        type="button"
        disabled={busy}
        aria-pressed={following}
        className={`btn rounded-full ${compact ? "h-8 px-3 text-xs" : "px-5"} ${following ? "" : "btn-primary"}`}
        onClick={async () => {
          setBusy(true);
          const err = await mutate("toggle_follow", { p_user: userId });
          setError(err);
          setBusy(false);
          reload();
          onChange?.();
        }}
      >
        {following ? "Siguiendo" : "Seguir"}
      </button></PendingLock>
      <FormError error={error} />
    </span>
  );
}
