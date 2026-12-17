"use client";

import { useState } from "react";
import { Guard } from "@/components/guard";
import { PostList } from "@/components/post-list";
import { Empty, PageTitle } from "@/components/ui";
import { useDb } from "@/lib/store";

export default function Feed() {
  const db = useDb();
  const [all, setAll] = useState(false);

  return (
    <Guard>
      {(me) => {
        const joined = new Set(db.communities.filter((c) => c.memberIds.includes(me.id)).map((c) => c.id));
        const items = db.showcases.filter((s) => all || joined.has(s.communityId)).sort((a, b) => b.at - a.at);
        return (
          <>
            <PageTitle title="Inicio">
              <div className="flex gap-1">
                {[false, true].map((v) => (
                  <button key={String(v)} type="button" aria-pressed={all === v} onClick={() => setAll(v)} className={`btn ${all === v ? "bg-subtle" : "border-transparent text-muted"}`}>
                    {v ? "Explorar" : "Tus comunidades"}
                  </button>
                ))}
              </div>
            </PageTitle>
            {items.length ? (
              <PostList items={items} showCommunity />
            ) : (
              <Empty text="Aún no hay nada aquí. Únete a una comunidad." href="/comunidades" action="Ver comunidades" />
            )}
          </>
        );
      }}
    </Guard>
  );
}
