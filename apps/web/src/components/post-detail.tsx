"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CommentForm, CommentList } from "./comments";
import { ensurePosts, loadComments, useDb } from "@/lib/store";
import { PostRow } from "./post-list";
import { SOCIAL } from "@/lib/types";
import { BackHeader, Empty, Loading } from "./ui";

export function PostDetail() {
  const { id } = useParams<{ id: string }>();
  const db = useDb();
  const item = db.showcases.find((s) => s.id === id);
  const [checked, setChecked] = useState<string | null>(null);
  const found = !!item;
  useEffect(() => {
    if (!db.ready) return;
    if (found) void loadComments(id);
    else void ensurePosts([id]).then(() => setChecked(id));
  }, [db.ready, found, id]);

  if (!item) return db.ready && checked === id ? <Empty text="No encontramos esa publicación." href="/inicio" action="Ir al inicio" /> : <Loading />;

  const community = db.communities.find((c) => c.id === item.communityId);

  return (
    <>
      <BackHeader title="Publicación" href={community?.slug === SOCIAL ? "/inicio" : community ? `/c/${community.slug}` : "/comunidades"} />
      <PostRow item={item} showCommunity standalone />

      {community?.slug !== SOCIAL && (
        <p className="px-1 text-xs text-muted">«Me gusta» es una reacción rápida. «Apoyar» dice que abriste el enlace y lo viste, y cuenta para la ronda.</p>
      )}
      <h2 className="px-1 pt-3 text-sm font-semibold">Comentarios</h2>
      <CommentList item={item} />
      <CommentForm key={item.id} item={item} />
    </>
  );
}
