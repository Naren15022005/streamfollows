"use client";

import { ImagePicker, UserAvatar } from "./media";
import { PendingLock } from "./pending";
import { useState } from "react";
import { actions, useDb } from "@/lib/store";
import { SOCIAL } from "@/lib/types";
import { Empty, FormError } from "./ui";

/** Publica un enlace en una de tus comunidades. Con `communityId` queda fijada. */
export function Composer({ communityId, onDone, expanded = false }: { communityId?: string; onDone?: () => void; expanded?: boolean }) {
  const db = useDb();
  const [open, setOpen] = useState(expanded);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [chosen, setChosen] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [image, setImage] = useState<Blob | null>(null);

  const me = db.users.find((u) => u.id === db.meId);
  if (!me) return null;
  const mine = db.communities.filter((c) => c.slug !== SOCIAL && c.memberIds.includes(me.id));
  if (!mine.length) {
    return expanded ? <Empty text="Únete a una comunidad para publicar." href="/comunidades" action="Explorar" /> : null;
  }
  const target = communityId ?? (chosen || mine[0].id);

  return (
    <PendingLock><form
      className="card flex gap-3 p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const result = await actions.publish(target, title, url, image);
        setBusy(false);
        setError(result.error ?? result.warning ?? null);
        if (result.error) return;
        setTitle("");
        setUrl("");
        setImage(null);
        // Con aviso, el formulario se queda para que se lea.
        if (result.warning) return;
        setOpen(expanded);
        onDone?.();
      }}
    >
      <UserAvatar userId={me.id} name={me.name} />
      <div className="min-w-0 flex-1 space-y-3">
        <input
          className="w-full bg-transparent py-2 text-lg placeholder:text-muted focus:outline-none"
          placeholder="Título de lo que compartes"
          aria-label="Título"
          required
          maxLength={100}
          value={title}
          onFocus={() => setOpen(true)}
          onChange={(e) => setTitle(e.target.value)}
        />
        {open && (
          <>
            <input type="url" required className="field" placeholder="Pega tu enlace (YouTube, Twitch, Kick, Spotify…)" aria-label="Enlace" value={url} onChange={(e) => setUrl(e.target.value)} />
            <ImagePicker value={image} onChange={setImage} />
            <div className="flex flex-wrap items-center justify-between gap-2">
              {communityId ? (
                <span />
              ) : (
                <select className="field w-auto max-w-full rounded-full text-sm" aria-label="Comunidad" value={target} onChange={(e) => setChosen(e.target.value)}>
                  {mine.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              )}
              <button className="btn btn-primary rounded-full px-5" disabled={busy}>Publicar</button>
            </div>
            <FormError error={error} />
          </>
        )}
      </div>
    </form></PendingLock>
  );
}
