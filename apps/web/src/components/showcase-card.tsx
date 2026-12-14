"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, ExternalLink, HeartHandshake, MessageCircle } from "lucide-react";
import { actions, useDb } from "@/lib/store";
import type { Showcase } from "@/lib/types";
import { PlatformTag } from "./platform";

export function ShowcaseCard({ item, canAct }: { item: Showcase; canAct: boolean }) {
  const db = useDb();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const name = (id: string) => db.users.find((u) => u.id === id)?.name ?? "Alguien";
  const mine = item.authorId === db.meId;
  const supported = db.meId !== null && item.supporterIds.includes(db.meId);

  return (
    <article className="card">
      <div className="flex flex-wrap items-center gap-2 text-sm text-muted">
        <PlatformTag platform={item.platform} />
        <span>{mine ? "Tu publicación" : name(item.authorId)}</span>
      </div>
      <h3 className="mt-3 font-display text-lg font-bold leading-snug">{item.title}</h3>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <a href={item.url} target="_blank" rel="noopener noreferrer" className="btn">
          <ExternalLink className="size-4" /> Ver
        </a>
        {!mine && (
          <button
            type="button"
            disabled={!canAct}
            aria-pressed={supported}
            onClick={() => actions.toggleSupport(item.id)}
            className={`btn disabled:cursor-not-allowed disabled:opacity-50 ${
              supported ? "border-transparent bg-support-soft text-support" : "btn-primary"
            }`}
          >
            {supported ? <Check className="size-4" /> : <HeartHandshake className="size-4" />}
            {supported ? "Apoyado" : "Apoyé"}
          </button>
        )}
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-label={`Comentarios: ${item.comments.length}`}
          className="btn"
        >
          <MessageCircle className="size-4" /> {item.comments.length}
        </button>
        <span className="ml-auto text-sm text-muted">
          {item.supporterIds.length} {item.supporterIds.length === 1 ? "apoyo" : "apoyos"}
        </span>
      </div>

      {open && (
        <div className="mt-4 space-y-3 border-t border-line pt-4">
          {item.comments.map((c) => (
            <p key={c.id} className="text-sm">
              <strong>{name(c.authorId)}</strong> <span className="text-muted">{c.text}</span>
            </p>
          ))}
          {canAct && !mine && (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const err = actions.comment(item.id, text);
                setError(err);
                if (!err) setText("");
              }}
            >
              <input
                className="field"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="¿Qué te pareció?"
                aria-label="Comentario"
              />
              <button className="btn">Enviar</button>
            </form>
          )}
          {!canAct && (
            <p className="text-sm text-muted">
              {db.meId ? "Únete para comentar." : <Link href="/entrar" className="underline">Entra para comentar.</Link>}
            </p>
          )}
          {error && <p role="alert" className="text-sm text-brand">{error}</p>}
        </div>
      )}
    </article>
  );
}
