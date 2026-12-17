"use client";

import { useState } from "react";
import { PendingLock } from "@/components/pending";
import { TagPicker } from "@/components/tags";
import { FormError } from "@/components/ui";
import { useCommunity } from "@/components/community-shell";
import { actions, DAILY_LIMIT } from "@/lib/store";

export default function Rules() {
  const { db, community } = useCommunity();
  const [error, setError] = useState<string | null>(null);
  if (!community) return null;
  return (
    <div className="card p-5">
      <ol className="list-decimal space-y-3 pl-5 text-sm">
        {community.rules.map((r) => <li key={r}>{r}</li>)}
        <li>Máximo {DAILY_LIMIT} publicaciones al día.</li>
      </ol>
      {community.ownerId === db.meId && (
        <div className="mt-6">
          <PendingLock>
            <TagPicker legend="Etiquetas de la comunidad" value={community.tags} onChange={async (tags) => setError(await actions.setCommunityTags(community.id, tags))} />
          </PendingLock>
          <FormError error={error} />
        </div>
      )}
    </div>
  );
}
