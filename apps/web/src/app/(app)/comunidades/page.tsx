"use client";

import Link from "@/components/link";
import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { CommunityCard } from "@/components/community-card";
import { TopicTabs } from "@/components/topic-tabs";
import { Empty, Loading } from "@/components/ui";
import { recommend, similar } from "@/lib/explore";
import { useQuery } from "@/lib/social";
import { useDb } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { SOCIAL, TAGS, type Community, type Tag } from "@/lib/types";

// Fuera del componente: solo se llama en el navegador, una vez por visita.
const newSeed = () => Math.random();

/** Rejilla con «Ver más». */
function Grid({ title, hint, items, step = 8 }: { title?: string; hint?: string; items: Community[]; step?: number }) {
  const [shown, setShown] = useState(step);
  if (!items.length) return null;
  return (
    <section className="space-y-4">
      {title && (
        <div>
          <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
          {hint && <p className="text-sm text-muted">{hint}</p>}
        </div>
      )}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(17rem,1fr))] gap-4">
        {items.slice(0, shown).map((c) => <CommunityCard key={c.id} community={c} />)}
      </ul>
      {items.length > shown && (
        <div className="text-center">
          <button type="button" className="btn rounded-full px-6" onClick={() => setShown(shown + step)}>Ver más</button>
        </div>
      )}
    </section>
  );
}

export default function Communities() {
  const db = useDb();
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<Tag | null>(null);
  // Lo tuyo al entrar (unirte no hace saltar las tarjetas) y la semilla de la visita, solo en el navegador.
  const [visit, setVisit] = useState<{ joined: Set<string>; seed: number } | null>(null);
  const all = db.communities.filter((c) => c.slug !== SOCIAL);
  if (db.ready && !visit) setVisit({ joined: new Set(all.filter((c) => db.meId && c.memberIds.includes(db.meId)).map((c) => c.id)), seed: newSeed() });
  const joined = visit?.joined;
  const seed = visit?.seed ?? 0;
  // La base ordena por afinidad (temas, a quién sigues, lo que te gusta); si falla, se calcula aquí.
  const ranked = useQuery<{ id: string }[]>(db.ready ? `explore:${db.meId ?? ""}` : null, () => supabase().rpc("suggest_communities", { p_limit: 50 }).select("id"));

  const own = all.filter((c) => joined?.has(c.id));
  const others = all.filter((c) => !joined?.has(c.id));
  const tags = new Set<Tag>([...(db.users.find((u) => u.id === db.meId)?.tags ?? []), ...own.flatMap((c) => c.tags)]);
  const local = recommend(others, tags, seed);
  const rank = new Map((ranked.data ?? []).map((r, i) => [r.id, i]));
  // Lo que la base no devolvió queda detrás, con el orden local.
  const recommended = [...local].sort((a, b) => (rank.get(a.id) ?? rank.size) - (rank.get(b.id) ?? rank.size));
  const newest = [...all].reverse(); // llegan de la más antigua a la más nueva

  const first = recommended.slice(0, 6);
  const used = new Set(first.map((c) => c.id));
  // «Parecidas a…»: una de las tuyas, distinta en cada visita, que tenga con qué compararse.
  const bases = own.map((b) => ({ base: b, list: similar(b, others).filter((c) => !used.has(c.id)) })).filter((x) => x.list.length);
  const like = bases[Math.floor(seed * bases.length)];
  like?.list.slice(0, 6).forEach((c) => used.add(c.id));

  const q = query.trim().toLowerCase();
  // Solo los temas que ya tienen comunidades.
  const topics = (Object.keys(TAGS) as Tag[]).filter((t) => all.some((c) => c.tags.includes(t)));
  const results = recommended.concat(own).filter((c) => (!topic || c.tags.includes(topic)) && `${c.name} ${c.description}`.toLowerCase().includes(q));
  // Sin tema ni búsqueda: la portada por secciones.
  const sections = !topic && !q;

  return (
    // `data-wide`: la página usa todo el ancho (ver globals.css).
    <div data-wide className="flex flex-col gap-6 pt-3">
      {/* En móvil el buscador baja a su propia fila. */}
      <header className="flex flex-wrap items-center gap-x-3 gap-y-4">
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Explorar</h1>
        </div>
        <label className="relative order-last block w-full md:order-none md:w-64 xl:w-80">
          <span className="sr-only">Buscar comunidades</span>
          <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input type="search" className="card h-11 w-full rounded-full pl-11 pr-4 text-sm placeholder:text-muted" placeholder="Busca por nombre o tema" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <Link href="/comunidades/nueva" aria-label="Crear comunidad" className="btn btn-primary h-11 shrink-0 rounded-full px-4 sm:px-5">
          <Plus className="size-4" /> <span className="hidden sm:inline">Crear comunidad</span>
        </Link>
      </header>

      {/* Los temas tienen todo el ancho para no cortarse. */}
      <div className="flex border-b border-ink/10">
        <TopicTabs topics={topics} value={topic} onChange={setTopic} />
      </div>

      {!joined || (!ranked.data && !ranked.error) ? (
        <Loading />
      ) : sections ? (
        all.length ? (
          <div className="space-y-8">
            <Grid title={db.meId ? "Recomendadas para ti" : "Destacadas"} items={recommended} />
            {like && <Grid key={like.base.id} title={`Parecidas a ${like.base.name}`} items={like.list} />}
            <Grid title="Nuevas" items={newest.filter((c) => !joined.has(c.id) && !used.has(c.id))} />
            <Grid title="Tus comunidades" items={own} />
          </div>
        ) : (
          <Empty text="Todavía no hay comunidades." href="/comunidades/nueva" action="Crear la primera" />
        )
      ) : results.length ? (
        <Grid key={`${topic}:${q}`} title={topic ? TAGS[topic] : "Resultados"} hint={`${results.length} ${results.length === 1 ? "comunidad" : "comunidades"}`} items={results} step={12} />
      ) : (
        // Sin pantalla vacía: se dice en una línea y se ofrece qué mirar.
        <div className="space-y-8">
          <p role="status" className="break-words text-sm text-muted">
            No hay resultados para <span className="font-semibold text-ink">«{query.trim() || (topic ? TAGS[topic] : "")}»</span>
          </p>
          <Grid title="Quizá te interesen" items={(recommended.length ? recommended : own).slice(0, 8)} />
        </div>
      )}
    </div>
  );
}
