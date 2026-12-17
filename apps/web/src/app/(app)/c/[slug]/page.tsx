"use client";

import { useCommunity } from "@/components/community-shell";
import { Composer } from "@/components/composer";
import { usePagedPosts } from "@/components/paged-posts";
import { PostList } from "@/components/post-list";
import { Empty, Loading } from "@/components/ui";

export default function Showroom() {
  const { community, member } = useCommunity();
  const { items, more, loading } = usePagedPosts("community_id", community?.id ?? "");
  if (!community) return null;
  return (
    <>
      {member && <Composer communityId={community.id} />}
      {loading ? <Loading /> : items.length ? <PostList items={items} /> : <Empty text="Todavía no hay publicaciones." />}
      {more}
    </>
  );
}
