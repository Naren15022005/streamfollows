"use client";

import { PendingLock } from "./pending";
import Link from "@/components/link";
import { Fragment, useEffect, useState } from "react";
import { Heart, HeartHandshake, MessageCircle, Rocket } from "lucide-react";
import { actions, useDb } from "@/lib/store";
import { openComments } from "@/lib/comments-modal";
import { BOOST_COST, formatPoints } from "@/lib/points";
import { mutate } from "@/lib/social";
import { secondsLeft } from "@/lib/support";
import { SOCIAL, type Showcase } from "@/lib/types";
import { ActionsMenu } from "./actions-menu";
import { LinkPreview } from "./link-preview";
import { PostImage, UserAvatar } from "./media";
import { FormError, timeAgo } from "./ui";

/** `standalone`: los comentarios ya se ven debajo (su página o la ventana). */
export function PostRow({ item, showCommunity = false, standalone = false }: { item: Showcase; showCommunity?: boolean; standalone?: boolean }) {
  const db = useDb();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [boosted, setBoosted] = useState(false);
  const author = db.users.find((u) => u.id === item.authorId);
  const community = db.communities.find((c) => c.id === item.communityId);
  const member = db.meId !== null && !!community?.memberIds.includes(db.meId);
  const mine = item.authorId === db.meId;
  const supported = item.supportedByMe;
  const openedAt = db.opens[item.id];
  const [now, setNow] = useState(() => Date.now());
  const left = secondsLeft(openedAt, Math.max(now, openedAt ?? 0));
  useEffect(() => {
    if (!left) return;
    const timer = setTimeout(() => setNow(Date.now()), 1000);
    return () => clearTimeout(timer);
  }, [left, now]);
  const waiting = !mine && member && !supported && left !== 0;
  const thought = item.kind === "discussion";
  const social = community?.slug === SOCIAL;
  const action = "inline-flex h-9 items-center max-md:min-h-11 gap-1.5 whitespace-nowrap rounded-full px-2.5 text-sm tabular-nums transition-colors";
  const locked = db.pending || db.mustChangePassword;
  const canDelete = mine && !locked;

  // Clic normal: ventana de comentarios. Con Ctrl o Cmd sigue abriendo la página.
  function showComments(e: React.MouseEvent<HTMLElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (!standalone) return openComments(item.id);
    // Ya se están viendo: se lleva al campo para escribir.
    (e.currentTarget.closest("dialog") ?? document).querySelector<HTMLElement>('[aria-label="Comentario"]')?.focus();
  }

  return (
    <article data-post={item.id} className="card p-4 sm:p-5">
      <header className="flex items-center gap-3">
        <Link href={`/u/${author?.handle}`} tabIndex={-1} aria-hidden>
          <UserAvatar userId={item.authorId} name={author?.name ?? "?"} />
        </Link>
        <div className="min-w-0 flex-1 leading-tight">
          <p className="flex min-w-0 items-baseline gap-1.5">
            <Link href={`/u/${author?.handle}`} className="truncate text-[15px] font-semibold hover:underline">{author?.name}</Link>
          </p>
          <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-muted">
            <span className="shrink-0">{timeAgo(item.at)}</span>
            {showCommunity && community && !social && (
              <>
                <span aria-hidden>·</span>
                <Link href={`/c/${community.slug}`} className="truncate font-medium hover:text-accent hover:underline">{community.name}</Link>
              </>
            )}
          </p>
        </div>
        <ActionsMenu
          target={{ p_post: item.id }}
          authorId={item.authorId}
          hidePostId={item.id}
          onDelete={canDelete ? async () => setError(await actions.removePost(item.id)) : undefined}
        />
      </header>

      {thought ? (
        <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-relaxed">{item.body || item.title}</p>
      ) : (
        <>
          <h2 className="mt-3 break-words text-[15px] font-medium leading-relaxed">
            <Link href={`/p/${item.id}`}>{item.title}</Link>
          </h2>
          <LinkPreview item={item} demo={!!community?.demo} />
          {mine && !!db.openCounts[item.id] && (
            <p className="mt-2 text-xs text-muted">
              {db.openCounts[item.id] === 1 ? "1 persona abrió" : `${db.openCounts[item.id]} personas abrieron`} tu enlace
            </p>
          )}
        </>
      )}
      {item.image && <PostImage path={item.image} alt={`Imagen de ${author?.name ?? "la publicación"}: ${item.title}`} />}

      <footer>
        <PendingLock><div className="-ml-2.5 mt-3 flex items-center gap-1">
          {db.ready && !db.meId ? (
            <Link href="/entrar" aria-label={`Me gusta: ${item.likeCount}. Entra para marcarlo`} className={`${action} text-muted hover:bg-subtle`}>
              <Heart className="size-[18px]" /> {item.likeCount}
            </Link>
          ) : (
            <button
              type="button"
              aria-label="Me gusta"
              aria-pressed={item.likedByMe}
              onClick={async () => setError(await actions.toggleLike(item.id))}
              className={`${action} enabled:hover:bg-subtle ${item.likedByMe ? "text-danger" : "text-muted"}`}
            >
              <Heart className={`size-[18px] ${item.likedByMe ? "fill-current" : ""}`} /> {item.likeCount} <span className="hidden sm:inline">Me gusta</span>
            </button>
          )}
          <Link href={`/p/${item.id}`} onClick={showComments} aria-label={`Comentarios: ${item.commentCount}`} className={`${action} text-muted hover:bg-accent-soft hover:text-accent`}>
            <MessageCircle className="size-[18px]" /> {item.commentCount}
          </Link>
          {mine && !thought && (
            <button
              type="button"
              disabled={boosted}
              className={`${action} ml-auto text-muted enabled:hover:bg-accent-soft enabled:hover:text-accent`}
              onClick={async () => {
                if (!confirm(`¿Impulsar 24 horas por ${formatPoints(BOOST_COST)} puntos?`)) return;
                const err = await mutate("boost_post", { p_post: item.id });
                setError(err);
                setBoosted(!err);
              }}
            >
              <Rocket className="size-[18px]" /> {boosted ? "Impulsada" : "Impulsar"}
            </button>
          )}
          {thought || mine ? null : db.ready && !db.meId ? (
            <Link href="/entrar" className={`${action} ml-auto bg-subtle px-3.5 font-medium hover:bg-ok-soft hover:text-ok`}>
              <HeartHandshake className="size-[18px]" /> Entra para apoyar
            </Link>
          ) : db.ready && !member && !locked && community ? (
            <Link href={`/c/${community.slug}`} className={`${action} ml-auto bg-subtle px-3.5 font-medium hover:bg-ok-soft hover:text-ok`}>
              <HeartHandshake className="size-[18px]" /> Únete para apoyar
            </Link>
          ) : (
            <button
              type="button"
              disabled={!member || busy || waiting}
              title={locked ? "Disponible cuando el administrador apruebe tu cuenta" : waiting ? "Abre el enlace y espera unos segundos para poder apoyar" : undefined}
              aria-describedby={locked ? "account-notice" : undefined}
              aria-pressed={supported}
              onClick={async () => {
                setBusy(true);
                setError(await actions.toggleSupport(item.id));
                setBusy(false);
              }}
              className={`${action} ml-auto px-3.5 font-medium disabled:cursor-default ${supported ? "bg-ok-soft text-ok" : "bg-subtle disabled:text-muted enabled:hover:bg-ok-soft enabled:hover:text-ok"}`}
            >
              <HeartHandshake className="size-[18px]" />
              {supported ? "Apoyado" : waiting ? (left === null ? "Abre el enlace" : `Apoyar en ${left} s`) : "Apoyar"}
            </button>
          )}
        </div></PendingLock>
        <FormError error={error} />
      </footer>
    </article>
  );
}

/** `after` son tarjetas intercaladas detrás de cada publicación, por posición. */
export function PostList({ items, showCommunity, after }: { items: Showcase[]; showCommunity?: boolean; after?: React.ReactNode[][] }) {
  return (
    <div className="space-y-3">
      {items.map((s, i) => (
        <Fragment key={s.id}>
          <PostRow item={s} showCommunity={showCommunity} />
          {after?.[i]}
        </Fragment>
      ))}
    </div>
  );
}
