"use client";

import { useState } from "react";
import { Composer } from "@/components/composer";
import { Guard } from "@/components/guard";
import { PostList } from "@/components/post-list";
import { Empty } from "@/components/ui";
import { useDb } from "@/lib/store";

export default function Feed() {
  const db = useDb();
  const [all, setAll] = useState(true);

  return (
    <Guard>
      {(me) => {
        const joined = new Set(db.communities.filter((c) => c.memberIds.includes(me.id)).map((c) => c.id));
        const items = db.showcases.filter((s) => all || joined.has(s.communityId)).sort((a, b) => b.at - a.at);
        return (
          <>
            <h1 className="sr-only">Inicio</h1>
            <div className="sticky top-14 z-10 -mx-4 grid grid-cols-2 border-b border-line bg-bg/90 backdrop-blur md:top-0">
              {[true, false].map((v) => (
                <button key={String(v)} type="button" aria-pressed={all === v} onClick={() => setAll(v)} className="flex justify-center hover:bg-subtle">
                  <span className={`border-b-[3px] py-3.5 text-sm ${all === v ? "border-accent font-semibold" : "border-transparent text-muted"}`}>
                    {v ? "Para ti" : "Tus comunidades"}
                  </span>
                </button>
              ))}
            </div>
            <Composer />
            {items.length ? (
              <PostList items={items} showCommunity />
            ) : (
              <Empty text="Tu muro está vacío. Únete a una comunidad." href="/comunidades" action="Explorar" />
            )}
          </>
        );
      }}
    </Guard>
  );
}
