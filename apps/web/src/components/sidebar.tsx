"use client";

import Link from "next/link";
import { useState } from "react";
import { actions, useDb } from "@/lib/store";
import { Avatar, FormError } from "./ui";

/** Columna derecha: tu ronda, sugerencias y tus comunidades. */
export function Sidebar() {
  const db = useDb();
  const [error, setError] = useState<string | null>(null);
  if (!db.ready) return null;

  const me = db.meId;
  const mine = db.communities.filter((c) => me && c.memberIds.includes(me));
  const ids = new Set(mine.map((c) => c.id));
  const others = db.showcases.filter((s) => ids.has(s.communityId) && s.authorId !== me);
  const done = others.filter((s) => me && s.supporterIds.includes(me)).length;
  const suggested = db.communities
    .filter((c) => !ids.has(c.id))
    .sort((a, b) => b.memberIds.length - a.memberIds.length)
    .slice(0, 4);

  return (
    <div className="space-y-6">
      {me && others.length > 0 && (
        <section className="rounded-2xl bg-subtle p-4">
          <h2 className="font-semibold">Tu ronda</h2>
          <p className="mt-1 text-sm text-muted">
            {done === others.length ? "Al día. Ya apoyaste todo." : `Te faltan ${others.length - done} por apoyar.`}
          </p>
          <progress aria-label="Avance de tu ronda" className="mt-3 h-1.5 w-full accent-accent" max={others.length} value={done} />
        </section>
      )}

      {suggested.length > 0 && (
        <section className="rounded-2xl bg-subtle p-4">
          <h2 className="font-semibold">Comunidades para ti</h2>
          <ul className="mt-3 space-y-3">
            {suggested.map((c) => (
              <li key={c.id} className="flex items-center gap-3">
                <Avatar name={c.name} className="size-9 text-xs" />
                <Link href={`/c/${c.slug}`} className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium hover:underline">{c.name}</span>
                  <span className="block text-xs text-muted">{c.memberIds.length} {c.memberIds.length === 1 ? "persona" : "personas"}</span>
                </Link>
                {me && (
                  <button type="button" className="btn btn-primary h-8 rounded-full px-3 text-xs" onClick={async () => setError(await actions.toggleMembership(c.id))}>
                    Unirme
                  </button>
                )}
              </li>
            ))}
          </ul>
          <FormError error={error} />
          <Link href="/comunidades" className="mt-3 block text-sm text-accent hover:underline">Ver todas</Link>
        </section>
      )}

      {mine.length > 0 && (
        <section className="px-4">
          <h2 className="text-sm font-semibold">Tus comunidades</h2>
          <ul className="mt-2 space-y-1">
            {mine.map((c) => (
              <li key={c.id}>
                <Link href={`/c/${c.slug}`} className="block truncate py-1 text-sm text-muted hover:text-ink">{c.name}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="px-4">
        <h2 className="text-sm font-semibold">Para jugar</h2>
        <Link href="/jugadores" className="mt-2 block py-1 text-sm text-muted hover:text-ink">Encontrar jugadores</Link>
        <Link href="/grupos" className="block py-1 text-sm text-muted hover:text-ink">Buscar grupo</Link>
        <Link href="/perfil/gamer" className="block py-1 text-sm text-muted hover:text-ink">Tu perfil gamer</Link>
      </section>

      <p className="flex gap-4 px-4 text-xs text-muted">
        <Link href="/como-funciona" className="hover:underline">Cómo funciona</Link>
        <Link href="/privacidad" className="hover:underline">Privacidad</Link>
      </p>
    </div>
  );
}
