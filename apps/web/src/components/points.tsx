"use client";

import { formatPoints } from "@/lib/points";
import { useQuery } from "@/lib/social";
import { supabase } from "@/lib/supabase";

export function Points() {
  const total = useQuery<number>("points", () => supabase().rpc("my_points"));
  if (total.data === null) return null;

  return (
    <p className="mt-3 text-sm">
      <b>{formatPoints(total.data)}</b> <span className="text-muted">puntos</span>
    </p>
  );
}
