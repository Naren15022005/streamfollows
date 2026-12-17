"use client";

import { useEffect, useRef, useState } from "react";
import { Link2 } from "lucide-react";
import { Composer } from "@/components/composer";
import { useDiscover } from "@/components/discover";
import { Guard } from "@/components/guard";
import { PostList } from "@/components/post-list";
import { ThoughtBox } from "@/components/thought-box";
import { Empty, FormError, Loading } from "@/components/ui";
import { refreshFeed, useFeedRun, useMarkSeen, type FeedRun } from "@/lib/feed";
import { useQuery } from "@/lib/social";
import { ensurePosts, useDb } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import type { Showcase } from "@/lib/types";

const TABS = [
  ["for_you", "Para ti", "Todavía no hay publicaciones."],
  ["following", "Siguiendo", "Sigue a otras personas para ver aquí lo que comparten."],
  ["communities", "Comunidades", "Únete a una comunidad para llenar tu muro."],
] as const;
type Tab = (typeof TABS)[number][0];
const PAGE = 20;

function Boosted() {
  const db = useDb();
  const { data } = useQuery<{ id: string }[]>("boosted", () => supabase().rpc("get_boosted"));
  const items = (data ?? []).map((r) => db.showcases.find((s) => s.id === r.id)).filter((s): s is Showcase => !!s);
  const boosted = (data ?? []).map((r) => r.id).join();
  useEffect(() => {
    if (db.ready && boosted) void ensurePosts(boosted.split(","));
  }, [db.ready, boosted]);
  if (!items.length) return null;
  return (
    <section className="space-y-3">
      <h2 className="px-1 text-xs font-semibold uppercase tracking-wide text-muted">Impulsadas</h2>
      <PostList items={items} showCommunity />
    </section>
  );
}

function FeedList({ tab, empty, run }: { tab: Tab; empty: string; run: FeedRun }) {
  const db = useDb();
  const [limit, setLimit] = useState(PAGE);
  // «Para ti» se pide por páginas; las demás pestañas, ampliando el límite.
  const forYou = tab === "for_you";
  const [more, setMore] = useState<{ rows: { id: string }[]; pages: number; done: boolean }>({ rows: [], pages: 1, done: false });
  // Se recarga al publicar: cambia la publicación más reciente.
  const newest = db.showcases[0]?.id ?? "";
  const discover = useDiscover();
  const forYouPage = (offset: number) => supabase().rpc("for_you_feed", { p_limit: PAGE, p_offset: offset, p_seed: run.seed, p_since: run.since }).select("id");
  const feed = useQuery<{ id: string }[]>(`feed:${tab}:${forYou ? `${PAGE}:${run.seed}` : limit}:${newest}`, () =>
    forYou ? forYouPage(0) : supabase().rpc("get_feed", { p_tab: tab, p_limit: limit }),
  );
  const [seen, setSeen] = useState<{ id: string }[]>([]);
  if (feed.data && feed.data !== seen) setSeen(feed.data);
  const first = feed.data ?? seen;
  // «Para ti» no va por fecha: lo que publiques después de cargarlo se pone arriba para que lo veas.
  const [before] = useState(() => (run.own ??= new Set(db.showcases.filter((s) => s.authorId === db.meId).map((s) => s.id))));
  const recent = Date.parse(run.since) - 600_000; // margen por si el reloj del equipo va adelantado
  const fresh = forYou ? db.showcases.filter((s) => s.authorId === db.meId && s.at > recent && !before.has(s.id)) : [];
  const rows = forYou ? [...new Map([...fresh, ...first, ...more.rows].map((r) => [r.id, r])).values()] : first;
  const hasMore = forYou ? first.length >= PAGE && !more.done : rows.length >= limit;

  async function loadMore() {
    if (!forYou) return setLimit(limit + PAGE);
    const { data, error } = await forYouPage(more.pages * PAGE);
    if (error) return;
    const next = data as { id: string }[];
    setMore((m) => ({ rows: [...m.rows, ...next], pages: m.pages + 1, done: next.length < PAGE }));
  }

  const wanted = rows.map((r) => r.id).join();
  useEffect(() => {
    if (db.ready && wanted) void ensurePosts(wanted.split(","));
  }, [db.ready, wanted]);

  const list = useRef<HTMLDivElement>(null);
  useMarkSeen(list, forYou && !!db.meId, db.showcases.length + wanted);

  if (feed.error) return <div className="py-6 text-center"><FormError error={feed.error} /></div>;
  if (!feed.data && !rows.length) return <Loading />;
  const byId = new Map(db.showcases.map((s) => [s.id, s]));
  const items = rows.map((r) => byId.get(r.id)).filter((s): s is Showcase => !!s);
  if (!items.length) {
    return (
      <>
        <Empty text={empty} href="/comunidades" action="Explorar" />
        {discover(0)}
      </>
    );
  }

  return (
    <>
      <div ref={list}>
        <PostList items={items} showCommunity after={discover(items.length)} />
      </div>
      {hasMore && (
        <div className="py-6 text-center">
          <button type="button" className="btn rounded-full" onClick={loadMore}>Ver más</button>
        </div>
      )}
    </>
  );
}

export default function Feed() {
  const [tab, setTab] = useState<Tab>("for_you");
  const [sharing, setSharing] = useState(false);
  const run = useFeedRun();

  return (
    <Guard>
      {() => (
        <>
          <h1 className="sr-only">Social</h1>
          <div className="sticky top-14 z-10 -mx-3 bg-canvas/95 px-3 py-1 backdrop-blur md:mx-0 md:px-0 md:py-2">
            <div className="flex gap-8 px-4">
              {TABS.map(([key, label]) => (
                <button key={key} type="button" aria-pressed={tab === key} onClick={() => (key === tab && key === "for_you" ? refreshFeed() : setTab(key))} className={`relative min-h-11 text-[15px] transition-colors after:absolute after:inset-x-0 after:bottom-0.5 after:h-[3px] after:rounded-full after:transition ${tab === key ? "font-semibold text-ink after:bg-ink" : "font-medium text-muted after:scale-x-0 hover:text-ink"}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          <ThoughtBox
            extra={
              <button type="button" title="Compartir enlace" aria-label={sharing ? "Cerrar enlace" : "Compartir enlace"} aria-expanded={sharing} onClick={() => setSharing(!sharing)} className={`grid size-11 shrink-0 place-items-center rounded-full text-accent hover:bg-accent-soft ${sharing ? "bg-accent-soft" : ""}`}>
                <Link2 aria-hidden className="size-6" />
              </button>
            }
          />
          {sharing && <Composer expanded onDone={() => setSharing(false)} />}
          <Boosted />
          {run && <FeedList key={tab === "for_you" ? `${tab}:${run.seed}` : tab} tab={tab} run={run} empty={TABS.find((t) => t[0] === tab)![2]} />}
        </>
      )}
    </Guard>
  );
}
