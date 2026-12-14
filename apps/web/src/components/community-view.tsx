"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { ShowcaseCard } from "@/components/showcase-card";
import { DAILY_LIMIT, actions, useDb } from "@/lib/store";
import { PLATFORMS, type Platform } from "@/lib/types";

export function CommunityView() {
  const { slug } = useParams<{ slug: string }>();
  const db = useDb();
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [platform, setPlatform] = useState<Platform>("youtube");
  const [error, setError] = useState<string | null>(null);

  const community = db.communities.find((c) => c.slug === slug);
  if (!community) {
    return db.ready ? (
      <p>No encontramos esa comunidad. <Link href="/comunidades" className="underline">Ver todas</Link></p>
    ) : (
      <p className="text-muted">Cargando…</p>
    );
  }

  const me = db.meId;
  const member = me !== null && community.memberIds.includes(me);
  const items = db.showcases.filter((s) => s.communityId === community.id);
  const others = items.filter((s) => s.authorId !== me);
  const done = me ? others.filter((s) => s.supporterIds.includes(me)).length : 0;

  return (
    <>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold">{community.name}</h1>
          <p className="mt-2 max-w-xl text-muted">{community.description}</p>
        </div>
        {!me ? (
          <Link href="/entrar" className="btn btn-primary">Entra para unirte</Link>
        ) : community.ownerId === me ? (
          <span className="rounded-full bg-support-soft px-3 py-1 text-sm font-semibold text-support">La creaste tú</span>
        ) : (
          <button type="button" className={`btn ${member ? "" : "btn-primary"}`} onClick={() => actions.toggleMembership(community.id)}>
            {member ? "Salir" : "Unirme"}
          </button>
        )}
      </header>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_18rem]">
        <section className="space-y-4" aria-label="Vitrina">
          {member && (
            <form
              className="card space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                const err = actions.publish(community.id, title, url, platform);
                setError(err);
                if (!err) {
                  setTitle("");
                  setUrl("");
                }
              }}
            >
              <h2 className="font-display text-lg font-bold">Comparte lo tuyo</h2>
              <input className="field" placeholder="Título" aria-label="Título" maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} />
              <div className="flex flex-col gap-3 sm:flex-row">
                <select className="field sm:w-40" aria-label="Plataforma" value={platform} onChange={(e) => setPlatform(e.target.value as Platform)}>
                  {Object.entries(PLATFORMS).map(([key, p]) => (
                    <option key={key} value={key}>{p.label}</option>
                  ))}
                </select>
                <input className="field" type="url" placeholder="https://…" aria-label="Enlace" value={url} onChange={(e) => setUrl(e.target.value)} />
              </div>
              {error && <p role="alert" className="text-sm text-brand">{error}</p>}
              <button className="btn btn-primary">Publicar</button>
            </form>
          )}
          {items.length === 0 && <p className="card text-muted">Todavía no hay publicaciones. Sé quien abra la ronda.</p>}
          {items.map((s) => (
            <ShowcaseCard key={s.id} item={s} canAct={member} />
          ))}
        </section>

        <aside className="order-first space-y-4 lg:order-none">
          <div className="card">
            <h2 className="font-display text-lg font-bold">Ronda de apoyo</h2>
            {member ? (
              <>
                <p className="mt-2 text-sm text-muted">Has apoyado {done} de {others.length}.</p>
                <progress aria-label="Avance de la ronda" className="mt-2 h-2 w-full accent-support" max={others.length || 1} value={done} />
              </>
            ) : (
              <p className="mt-2 text-sm text-muted">Únete para participar.</p>
            )}
            <p className="mt-3 text-xs text-muted">Máximo {DAILY_LIMIT} publicaciones al día.</p>
          </div>
          <div className="card">
            <h2 className="font-display text-lg font-bold">Reglas</h2>
            <ol className="mt-2 list-decimal space-y-1 pl-4 text-sm text-muted">
              {community.rules.map((r) => <li key={r}>{r}</li>)}
            </ol>
          </div>
        </aside>
      </div>
    </>
  );
}
