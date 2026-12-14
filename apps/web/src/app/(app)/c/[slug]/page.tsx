"use client";

import { useCommunity } from "@/components/community-shell";
import { Composer } from "@/components/composer";
import { PostList } from "@/components/post-list";
import { Empty } from "@/components/ui";

export default function Showroom() {
  const { db, community, member } = useCommunity();
  if (!community) return null;
  const items = db.showcases.filter((s) => s.communityId === community.id).sort((a, b) => b.at - a.at);
  return (
    <>
      {member && <Composer communityId={community.id} />}
      {items.length ? <PostList items={items} /> : <Empty text="Todavía no hay publicaciones." />}
    </>
  );
}
