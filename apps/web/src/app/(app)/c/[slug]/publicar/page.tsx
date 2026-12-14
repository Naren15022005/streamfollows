"use client";

import { useRouter } from "next/navigation";
import { useCommunity } from "@/components/community-shell";
import { Composer } from "@/components/composer";
import { Empty } from "@/components/ui";

export default function Publish() {
  const router = useRouter();
  const { community, member } = useCommunity();
  if (!community) return null;
  if (!member) return <Empty text="Únete a la comunidad para publicar." />;
  return <Composer expanded communityId={community.id} onDone={() => router.push(`/c/${community.slug}`)} />;
}
