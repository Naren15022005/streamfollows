"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, HeartHandshake, MessageCircle, Play } from "lucide-react";
import { actions, useDb } from "@/lib/store";
import { PLATFORMS, type Showcase } from "@/lib/types";
import { Avatar, DemoBadge, FormError, timeAgo } from "./ui";

/** Vista previa del enlace con el color de la plataforma. */
function LinkPreview({ item }: { item: Showcase }) {
  const platform = PLATFORMS[item.platform];
  let host = item.url;
  try {
    host = new URL(item.url).hostname.replace(/^www\./, "");
  } catch {}
  return (
    <a href={item.url} target="_blank" rel="noopener noreferrer" className="group mt-3 block overflow-hidden rounded-2xl border border-line">
      <span className="grid aspect-[16/6] place-items-center" style={{ background: `color-mix(in srgb, ${platform.color} 12%, white)` }}>
        <span className="grid size-14 place-items-center rounded-full text-white transition-transform group-hover:scale-110" style={{ background: platform.color }}>
          <Play aria-hidden className="size-6 fill-current" />
        </span>
      </span>
      <span className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm">
        <span className="min-w-0 truncate">
          <span className="font-medium">{platform.label}</span> <span className="text-muted">· {host}</span>
        </span>
        <ArrowUpRight aria-hidden className="size-4 shrink-0 text-muted" />
      </span>
    </a>
  );
}

export function PostRow({ item, showCommunity = false }: { item: Showcase; showCommunity?: boolean }) {
  const db = useDb();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const author = db.users.find((u) => u.id === item.authorId);
  const community = db.communities.find((c) => c.id === item.communityId);
  const member = db.meId !== null && !!community?.memberIds.includes(db.meId);
  const mine = item.authorId === db.meId;
  const supported = db.meId !== null && item.supporterIds.includes(db.meId);
  const action = "inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm transition-colors";

  return (
    <article className="flex gap-3 px-4 py-4">
      <Link href={`/u/${author?.handle}`} tabIndex={-1} aria-hidden>
        <Avatar name={author?.name ?? "?"} />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-1.5 text-sm">
          <Link href={`/u/${author?.handle}`} className="font-semibold hover:underline">{author?.name}</Link>
          <span className="text-muted">@{author?.handle} · {timeAgo(item.at)}</span>
          {community?.demo && <DemoBadge />}
        </p>
        {showCommunity && community && (
          <Link href={`/c/${community.slug}`} className="text-xs font-medium text-accent hover:underline">{community.name}</Link>
        )}
        <h3 className="mt-1 text-[15px] leading-relaxed">
          <Link href={`/p/${item.id}`}>{item.title}</Link>
        </h3>
        <LinkPreview item={item} />
        <div className="-ml-3 mt-2 flex items-center gap-1">
          {db.ready && !db.meId ? (
            <Link href="/entrar" className={`${action} text-muted hover:bg-ok-soft hover:text-ok`}>
              <HeartHandshake className="size-5" /> Entra para apoyar <span className="tabular-nums">{item.supporterIds.length}</span>
            </Link>
          ) : (
            <button
              type="button"
              disabled={mine || !member || busy}
              title={mine ? "Es tu publicación" : member ? undefined : "Únete a la comunidad para apoyar"}
              aria-pressed={supported}
              onClick={async () => {
                setBusy(true);
                setError(await actions.toggleSupport(item.id));
                setBusy(false);
              }}
              className={`${action} disabled:cursor-default ${supported ? "font-semibold text-ok" : "text-muted enabled:hover:bg-ok-soft enabled:hover:text-ok"}`}
            >
              <HeartHandshake className="size-5" />
              {supported ? "Apoyado" : "Apoyé"}
              <span className="tabular-nums">{item.supporterIds.length}</span>
            </button>
          )}
          <Link href={`/p/${item.id}`} aria-label={`Comentarios: ${item.comments.length}`} className={`${action} text-muted hover:bg-accent-soft hover:text-accent`}>
            <MessageCircle className="size-5" /> {item.comments.length}
          </Link>
        </div>
        <FormError error={error} />
      </div>
    </article>
  );
}

export function PostList({ items, showCommunity }: { items: Showcase[]; showCommunity?: boolean }) {
  return (
    <div className="-mx-4 divide-y divide-line">
      {items.map((s) => (
        <PostRow key={s.id} item={s} showCommunity={showCommunity} />
      ))}
    </div>
  );
}
