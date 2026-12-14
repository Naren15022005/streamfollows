"use client";

import { useCommunity } from "@/components/community-shell";
import { PostList } from "@/components/post-list";
import { Empty } from "@/components/ui";

export default function Showroom() {
  const { db, community } = useCommunity();
  if (!community) return null;
  const items = db.showcases.filter((s) => s.communityId === community.id).sort((a, b) => b.at - a.at);
  return items.length ? <PostList items={items} /> : <Empty text="Todavía no hay publicaciones." />;
}
