"use client";

import Link from "next/link";
import { ArrowUpRight, Check, MessageSquare } from "lucide-react";
import { actions, useDb } from "@/lib/store";
import type { Showcase } from "@/lib/types";
import { Avatar, PlatformTag } from "./ui";

export function PostRow({ item, showCommunity = false }: { item: Showcase; showCommunity?: boolean }) {
  const db = useDb();
  const author = db.users.find((u) => u.id === item.authorId);
  const community = db.communities.find((c) => c.id === item.communityId);
  const member = db.meId !== null && !!community?.memberIds.includes(db.meId);
  const mine = item.authorId === db.meId;
  const supported = db.meId !== null && item.supporterIds.includes(db.meId);
  const supports = item.supporterIds.length;

  return (
    <article className="flex gap-3 p-4">
      <Avatar name={author?.name ?? "?"} />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 text-sm">
          <Link href={`/u/${author?.handle}`} className="font-medium hover:underline">{author?.name}</Link>
          <PlatformTag platform={item.platform} />
          {showCommunity && community && (
            <Link href={`/c/${community.slug}`} className="text-xs text-muted hover:underline">en {community.name}</Link>
          )}
        </p>
        <h3 className="mt-1 text-[15px] leading-snug">
          <Link href={`/p/${item.id}`} className="hover:underline">{item.title}</Link>
        </h3>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {!mine && (
            <button
              type="button"
              disabled={!member}
              title={member ? undefined : "Únete a la comunidad para apoyar"}
              aria-pressed={supported}
              onClick={() => actions.toggleSupport(item.id)}
              className={`btn ${supported ? "border-transparent bg-ok-soft text-ok" : ""}`}
            >
              {supported && <Check className="size-4" />}
              {supported ? "Apoyado" : "Apoyé"}
            </button>
          )}
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="btn">
            Abrir <ArrowUpRight className="size-4" />
          </a>
          <Link href={`/p/${item.id}`} className="btn" aria-label={`Comentarios: ${item.comments.length}`}>
            <MessageSquare className="size-4" /> {item.comments.length}
          </Link>
          <span className="ml-auto text-xs text-muted">{supports} {supports === 1 ? "apoyo" : "apoyos"}</span>
        </div>
      </div>
    </article>
  );
}

export function PostList({ items, showCommunity }: { items: Showcase[]; showCommunity?: boolean }) {
  return (
    <div className="panel divide-y divide-line">
      {items.map((s) => (
        <PostRow key={s.id} item={s} showCommunity={showCommunity} />
      ))}
    </div>
  );
}
