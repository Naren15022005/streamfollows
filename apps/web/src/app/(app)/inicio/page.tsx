"use client";

import { useState } from "react";
import { Composer } from "@/components/composer";
import { Guard } from "@/components/guard";
import { PostList } from "@/components/post-list";
import { Empty, FormError, Loading } from "@/components/ui";
import { useQuery } from "@/lib/social";
import { useDb } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import type { Showcase } from "@/lib/types";

const TABS = [
  ["for_you", "Para ti", "Todavía no hay publicaciones."],
  ["following", "Siguiendo", "Sigue a otras personas para ver aquí lo que comparten."],
  ["communities", "Comunidades", "Únete a una comunidad para llenar tu muro."],
] as const;
type Tab = (typeof TABS)[number][0];
const PAGE = 20;

function FeedList({ tab, empty }: { tab: Tab; empty: string }) {
  const db = useDb();
  const [limit, setLimit] = useState(PAGE);
  // Se recarga al publicar: cambia la publicación más reciente.
  const newest = db.showcases[0]?.id ?? "";
  const feed = useQuery<{ id: string }[]>(`feed:${tab}:${limit}:${newest}`, () => supabase().rpc("get_feed", { p_tab: tab, p_limit: limit }));
  const [seen, setSeen] = useState<{ id: string }[]>([]);
  if (feed.data && feed.data !== seen) setSeen(feed.data);
  const rows = feed.data ?? seen;

  if (feed.error) return <div className="py-6 text-center"><FormError error={feed.error} /></div>;
  if (!feed.data && !rows.length) return <Loading />;
  const byId = new Map(db.showcases.map((s) => [s.id, s]));
  const items = rows.map((r) => byId.get(r.id)).filter((s): s is Showcase => !!s);
  if (!items.length) return <Empty text={empty} href="/comunidades" action="Explorar" />;

  return (
    <>
      <PostList items={items} showCommunity />
      {rows.length >= limit && (
        <div className="py-6 text-center">
          <button type="button" className="btn rounded-full" onClick={() => setLimit(limit + PAGE)}>Ver más</button>
        </div>
      )}
    </>
  );
}

export default function Feed() {
  const [tab, setTab] = useState<Tab>("for_you");

  return (
    <Guard>
      {() => (
        <>
          <h1 className="sr-only">Inicio</h1>
          <div className="sticky top-14 z-10 -mx-4 grid grid-cols-3 border-b border-line bg-bg/90 backdrop-blur md:top-0">
            {TABS.map(([key, label]) => (
              <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)} className="flex justify-center hover:bg-subtle">
                <span className={`border-b-[3px] py-3.5 text-sm ${tab === key ? "border-accent font-semibold" : "border-transparent text-muted"}`}>{label}</span>
              </button>
            ))}
          </div>
          <Composer />
          <FeedList key={tab} tab={tab} empty={TABS.find((t) => t[0] === tab)![2]} />
        </>
      )}
    </Guard>
  );
}
