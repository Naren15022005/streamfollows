"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCommunity } from "@/components/community-shell";
import { Empty, FormError } from "@/components/ui";
import { actions } from "@/lib/store";
import { PLATFORMS, type Platform } from "@/lib/types";

export default function Publish() {
  const router = useRouter();
  const { community, member } = useCommunity();
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [platform, setPlatform] = useState<Platform>("youtube");
  const [error, setError] = useState<string | null>(null);

  if (!community) return null;
  if (!member) return <Empty text="Únete a la comunidad para publicar." />;

  return (
    <form
      className="panel space-y-4 p-5"
      onSubmit={(e) => {
        e.preventDefault();
        const err = actions.publish(community.id, title, url, platform);
        setError(err);
        if (!err) router.push(`/c/${community.slug}`);
      }}
    >
      <div>
        <label className="label" htmlFor="title">Título</label>
        <input id="title" className="field" maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="platform">Plataforma</label>
        <select id="platform" className="field" value={platform} onChange={(e) => setPlatform(e.target.value as Platform)}>
          {Object.entries(PLATFORMS).map(([key, p]) => <option key={key} value={key}>{p.label}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="url">Enlace</label>
        <input id="url" type="url" className="field" placeholder="https://" value={url} onChange={(e) => setUrl(e.target.value)} />
      </div>
      <FormError error={error} />
      <button className="btn btn-primary">Publicar</button>
    </form>
  );
}
