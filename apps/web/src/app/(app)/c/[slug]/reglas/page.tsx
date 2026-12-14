"use client";

import { useCommunity } from "@/components/community-shell";
import { DAILY_LIMIT } from "@/lib/store";

export default function Rules() {
  const { community } = useCommunity();
  if (!community) return null;
  return (
    <div className="panel p-5">
      <ol className="list-decimal space-y-3 pl-5 text-sm">
        {community.rules.map((r) => <li key={r}>{r}</li>)}
        <li>Máximo {DAILY_LIMIT} publicaciones al día.</li>
      </ol>
    </div>
  );
}
