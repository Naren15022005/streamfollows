"use client";

import { useRef, useState } from "react";
import { SendHorizontal, Smile } from "lucide-react";
import Link from "@/components/link";
import { actions, useDb } from "@/lib/store";
import { SOCIAL, type Showcase } from "@/lib/types";
import { ActionsMenu } from "./actions-menu";
import { UserAvatar } from "./media";
import { PendingLock } from "./pending";
import { FormError, Loading, timeAgo } from "./ui";

const EMOJIS = ["😀", "😂", "😍", "😎", "🔥", "👏", "💪", "🙌", "❤️", "🎮", "🎵", "😮"];

/** Caja para comentar o, si aún no se puede, la invitación a entrar o unirse. */
export function CommentForm({ item, className = "card p-3", onSent }: { item: Showcase; className?: string; onSent?: () => void }) {
  const db = useDb();
  const input = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [emojis, setEmojis] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const community = db.communities.find((c) => c.id === item.communityId);
  const member = db.meId !== null && !!community?.memberIds.includes(db.meId);
  const me = db.users.find((u) => u.id === db.meId);
  // Las mismas reglas que aplica la base: en los enlaces no comenta quien los publica y piden algo más que un saludo.
  const link = item.kind !== "discussion";
  const short = link && text.trim().length > 0 && text.trim().length < 10;

  if (link && item.authorId === db.meId) return <p className={`${className} text-sm text-muted`}>En tus enlaces comentan los demás.</p>;

  if (!member || !me) {
    // Con la cuenta pendiente basta el aviso de arriba: no se invita a unirse.
    if (!db.ready || db.pending || db.mustChangePassword) return null;
    return (
      <div className={`${className} flex flex-wrap items-center gap-3`}>
        {db.meId ? (
          <Link href={community ? `/c/${community.slug}` : "/comunidades"} className="btn btn-primary">Únete para comentar</Link>
        ) : (
          <Link href="/entrar" className="btn btn-primary">Entra para comentar</Link>
        )}
        {community?.slug !== SOCIAL && <p className="text-sm text-muted">Aquí se comenta antes de publicar.</p>}
      </div>
    );
  }

  function addEmoji(emoji: string) {
    const el = input.current;
    const start = el?.selectionStart ?? text.length;
    const end = el?.selectionEnd ?? text.length;
    setText((text.slice(0, start) + emoji + text.slice(end)).slice(0, 400));
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + emoji.length, start + emoji.length);
    });
  }

  return (
    <PendingLock><form
      className={className}
      onSubmit={async (e) => {
        e.preventDefault();
        if (!text.trim() || short || busy) return;
        setBusy(true);
        const err = await actions.comment(item.id, text);
        setBusy(false);
        setError(err);
        if (err) return;
        setText("");
        setEmojis(false);
        onSent?.();
      }}
    >
      <div className="flex items-start gap-2">
        <UserAvatar userId={me.id} name={me.name} className="mt-1 size-9 text-xs" />
        <div className="min-w-0 flex-1 rounded-2xl bg-subtle focus-within:ring-1 focus-within:ring-ink/20">
          <textarea
            ref={input}
            aria-label="Comentario"
            placeholder={`Comentar como ${me.name}`}
            rows={1}
            maxLength={400}
            // El contorno lo pone la caja entera.
            className="block max-h-32 w-full resize-none bg-transparent px-4 pt-2.5 text-base leading-6 [field-sizing:content] placeholder:text-muted focus-visible:outline-none!"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              // Con teclado físico, Intro envía y Mayús+Intro baja de línea.
              if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || !window.matchMedia("(pointer: fine)").matches) return;
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }}
          />
          {emojis && (
            <div className="flex flex-wrap px-2">
              {EMOJIS.map((emoji) => (
                <button key={emoji} type="button" className="grid size-9 place-items-center rounded-full text-xl hover:bg-bg" onClick={() => addEmoji(emoji)}>{emoji}</button>
              ))}
            </div>
          )}
          <div className="flex items-center gap-2 px-2 pb-1">
            <button type="button" aria-label="Emojis" aria-expanded={emojis} className={`grid size-9 place-items-center rounded-full hover:bg-bg hover:text-ink ${emojis ? "bg-bg text-ink" : "text-muted"}`} onClick={() => setEmojis(!emojis)}>
              <Smile aria-hidden className="size-5" />
            </button>
            <p className="min-w-0 flex-1 truncate text-right text-xs text-muted">{short ? "Mínimo 10 caracteres" : text.length > 300 ? `${text.length}/400` : ""}</p>
            <button aria-label="Comentar" disabled={busy || short || !text.trim()} className="grid size-9 place-items-center rounded-full text-accent enabled:hover:bg-bg disabled:text-muted/50">
              <SendHorizontal aria-hidden className="size-5" />
            </button>
          </div>
        </div>
      </div>
      <FormError error={error} />
    </form></PendingLock>
  );
}

/** Comentarios en el orden en que se escribieron. `bubbles`: estilo compacto de la ventana. */
export function CommentList({ item, bubbles = false }: { item: Showcase; bubbles?: boolean }) {
  const db = useDb();
  if (item.commentCount === 0) return <p className="px-1 text-sm text-muted">Sin comentarios todavía.</p>;
  if (!item.comments.length) return <Loading />;
  return (
    <ul className={bubbles ? "space-y-4" : "space-y-2"}>
      {item.comments.map((c) => {
        const author = db.users.find((u) => u.id === c.authorId);
        return (
          <li key={c.id} className={bubbles ? "flex gap-2" : "card flex gap-3 p-4"}>
            <UserAvatar userId={c.authorId} name={author?.name ?? "?"} className={bubbles ? "size-8 text-xs" : undefined} />
            <div className="min-w-0 flex-1 text-sm">
              <div className={bubbles ? "w-fit max-w-full rounded-2xl bg-subtle px-3 py-2" : ""}>
                <p className="font-medium">{author?.name}</p>
                <p className={`whitespace-pre-wrap break-words ${bubbles ? "" : "text-muted"}`}>{c.text}</p>
              </div>
              {bubbles && <p className="mt-1 px-3 text-xs text-muted">{timeAgo(c.at)}</p>}
            </div>
            <ActionsMenu target={{ p_comment: c.id }} authorId={c.authorId} />
          </li>
        );
      })}
    </ul>
  );
}
