"use client";

import { useCommunity } from "@/components/community-shell";
import { PostList } from "@/components/post-list";
import { Empty } from "@/components/ui";

export default function Round() {
  const { db, community, member } = useCommunity();
  if (!community) return null;
  if (!member) return <Empty text="Únete a la comunidad para participar en la ronda." />;

  const me = db.meId!;
  const others = db.showcases.filter((s) => s.communityId === community.id && s.authorId !== me);
  const pending = others.filter((s) => !s.supporterIds.includes(me));
  const done = others.length - pending.length;

  return (
    <>
      <div className="-mx-4 border-b border-line px-4 py-4">
        <p className="flex justify-between text-sm">
          <span className="font-medium">Tu avance</span>
          <span className="text-muted">{done} de {others.length}</span>
        </p>
        <progress aria-label="Avance de la ronda" className="mt-2 h-1.5 w-full accent-accent" max={others.length || 1} value={done} />
      </div>
      {pending.length ? <PostList items={pending} /> : <Empty text="Ronda completada. No te queda nada pendiente." />}
    </>
  );
}
