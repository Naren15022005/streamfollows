"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCommunity } from "@/components/community-shell";
import { Empty, FormError } from "@/components/ui";
import { actions } from "@/lib/store";
import { PLATFORMS } from "@/lib/types";

export default function Publish() {
  const router = useRouter();
  const { community, member } = useCommunity();
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!community) return null;
  if (!member) return <Empty text="Únete a la comunidad para publicar." />;

  return (
    <form
      className="panel space-y-4 p-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const err = await actions.publish(community.id, title, url);
        setBusy(false);
        setError(err);
        if (!err) router.push(`/c/${community.slug}`);
      }}
    >
      <div>
        <label className="label" htmlFor="title">Título</label>
        <input id="title" className="field" maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="url">Enlace</label>
        <input id="url" type="url" className="field" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} />
        <p className="mt-1 text-xs text-muted">{Object.values(PLATFORMS).map((p) => p.label).join(", ")}.</p>
      </div>
      <FormError error={error} />
      <button className="btn btn-primary" disabled={busy}>Publicar</button>
    </form>
  );
}
