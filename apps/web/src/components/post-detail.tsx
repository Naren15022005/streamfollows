"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { actions, useDb } from "@/lib/store";
import { PostRow } from "./post-list";
import { Avatar, Empty, FormError, Loading } from "./ui";

export function PostDetail() {
  const { id } = useParams<{ id: string }>();
  const db = useDb();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [reported, setReported] = useState(false);
  const item = db.showcases.find((s) => s.id === id);

  if (!item) return db.ready ? <Empty text="No encontramos esa publicación." href="/inicio" action="Ir al inicio" /> : <Loading />;

  const community = db.communities.find((c) => c.id === item.communityId);
  const member = db.meId !== null && !!community?.memberIds.includes(db.meId);

  return (
    <>
      {community && <Link href={`/c/${community.slug}`} className="block py-3 text-sm text-muted hover:text-ink">← {community.name}</Link>}
      <div className="-mx-4 border-b border-line"><PostRow item={item} showCommunity /></div>

      {member && item.authorId !== db.meId && (
        <button
          type="button"
          className="mt-2 text-xs text-muted hover:text-ink disabled:cursor-default"
          disabled={reported}
          onClick={async () => {
            const reason = prompt("¿Por qué reportas esta publicación?");
            if (!reason) return;
            const err = await actions.report(item.id, reason);
            setError(err);
            setReported(!err);
          }}
        >
          {reported ? "Reporte enviado" : "Reportar publicación"}
        </button>
      )}

      <h2 className="mt-8 text-sm font-semibold">Comentarios</h2>
      {member && item.authorId !== db.meId && (
        <form
          className="mt-3 flex gap-2"
          onSubmit={async (e) => {
            e.preventDefault();
            const err = await actions.comment(item.id, text);
            setError(err);
            if (!err) setText("");
          }}
        >
          <input className="field" aria-label="Comentario" placeholder="Escribe algo útil" maxLength={400} value={text} onChange={(e) => setText(e.target.value)} />
          <button className="btn btn-primary">Comentar</button>
        </form>
      )}
      <div className="mt-2"><FormError error={error} /></div>
      {item.comments.length === 0 ? (
        <p className="mt-3 text-sm text-muted">{member ? "Sin comentarios todavía." : "Sin comentarios. Únete para comentar."}</p>
      ) : (
        <ul className="mt-3 space-y-4">
          {item.comments.map((c) => {
            const author = db.users.find((u) => u.id === c.authorId);
            return (
              <li key={c.id} className="flex gap-3">
                <Avatar name={author?.name ?? "?"} />
                <div className="text-sm">
                  <p className="font-medium">{author?.name}</p>
                  <p className="text-muted">{c.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
