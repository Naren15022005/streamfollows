"use client";

import { useState } from "react";
import { mutate, useQuery } from "@/lib/social";
import { useDb } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { FormError } from "./ui";

export function FollowButton({ userId, onChange }: { userId: string; onChange?: () => void }) {
  const { meId } = useDb();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { data, reload } = useQuery<{ followed_id: string }[]>(meId && meId !== userId ? `follow:${meId}:${userId}` : null, () =>
    supabase().from("follows").select("followed_id").eq("follower_id", meId!).eq("followed_id", userId),
  );

  if (!meId || meId === userId || !data) return null;
  const following = data.length > 0;

  return (
    <span className="inline-flex flex-col items-end">
      <button
        type="button"
        disabled={busy}
        aria-pressed={following}
        className={`btn rounded-full px-5 ${following ? "" : "btn-primary"}`}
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
      </button>
      <FormError error={error} />
    </span>
  );
}
