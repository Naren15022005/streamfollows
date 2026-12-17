"use client";

import Link from "@/components/link";
import { usePathname } from "next/navigation";
import { useDb } from "@/lib/store";
import { SOCIAL } from "@/lib/types";

/** Columna derecha: tu ronda y tus comunidades. Las sugerencias van en el feed. */
export function Sidebar() {
  const db = useDb();
  // En Explorar la lista ya está en el centro.
  const pathname = usePathname();
  const onExplore = pathname === "/comunidades";
  // La comunidad que ya estás viendo no se repite.
  const current = pathname.startsWith("/c/") ? pathname.split("/")[2] : null;
  if (!db.ready) return null;

  const me = db.meId;
  const mine = db.communities.filter((c) => c.slug !== SOCIAL && me && c.memberIds.includes(me));
  const ids = new Set(mine.map((c) => c.id));
  const others = db.showcases.filter((s) => s.kind !== "discussion" && ids.has(s.communityId) && s.authorId !== me);
  const done = others.filter((s) => s.supportedByMe).length;

  return (
    <div className="space-y-3">
      {me && others.length > 0 && (
        <section className="card p-4">
          <h2 className="text-sm font-semibold">Tu ronda</h2>
          <p className="mt-1 text-sm text-muted">
            {done === others.length ? "Al día. Ya apoyaste todo." : `Te faltan ${others.length - done} por apoyar.`}
          </p>
          <div role="progressbar" aria-label="Avance de tu ronda" aria-valuemin={0} aria-valuemax={others.length} aria-valuenow={done} className="mt-3 h-1.5 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-accent" style={{ width: `${(done / others.length) * 100}%` }} />
          </div>
        </section>
      )}

      {!onExplore && mine.some((c) => c.slug !== current) && (
        <section className="card p-4">
          <h2 className="text-sm font-semibold">Tus comunidades</h2>
          <ul className="mt-2 space-y-1">
            {mine.filter((c) => c.slug !== current).map((c) => (
              <li key={c.id}>
                <Link href={`/c/${c.slug}`} className="block truncate py-1 text-sm text-muted hover:text-ink">{c.name}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="flex gap-4 px-4 text-xs text-muted xl:hidden">
        <Link href="/como-funciona" className="hover:underline">Cómo funciona</Link>
        <Link href="/privacidad" className="hover:underline">Privacidad</Link>
      </p>
    </div>
  );
}
