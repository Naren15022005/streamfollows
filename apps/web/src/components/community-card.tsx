"use client";

import { useState } from "react";
import Link from "@/components/link";
import { actions, useDb } from "@/lib/store";
import { TAGS, type Community } from "@/lib/types";
import { Avatar, FormError, hue } from "./ui";

/** Tarjeta de Explorar: el nombre la hace entera pulsable; la acción va abajo, alineada en toda la fila. */
export function CommunityCard({ community: c }: { community: Community }) {
  const db = useDb();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const member = db.meId !== null && c.memberIds.includes(db.meId);
  const locked = db.pending || db.mustChangePassword;
  const h = hue(c.name);
  // «Creadores» no distingue nada si hay temas más concretos, y con dos basta para que no se corte.
  const topics = (c.tags.length > 1 ? c.tags.filter((t) => t !== "creator") : c.tags).slice(0, 2);
  const action = "btn relative z-10 h-10 w-full rounded-full text-sm font-semibold";

  return (
    <li className="card relative flex flex-col overflow-hidden">
      <div aria-hidden className="h-16" style={{ background: `linear-gradient(120deg, hsl(${h} 75% 88%), hsl(${(h + 50) % 360} 70% 80%))` }} />
      <div className="flex flex-1 flex-col px-4 pb-4">
        <Avatar name={c.name} className="relative -mt-7 size-14 text-lg ring-4 ring-bg" />
        <h3 className="mt-3 line-clamp-1 text-base font-semibold tracking-tight">
          <Link href={`/c/${c.slug}`} className="after:absolute after:inset-0 after:rounded-[inherit]">{c.name}</Link>
        </h3>
        <p className="truncate text-xs text-muted">
          {c.memberCount} {c.memberCount === 1 ? "miembro" : "miembros"}
          {!!topics.length && ` · ${topics.map((t) => TAGS[t]).join(", ")}`}
        </p>
        <p className="mb-4 mt-2 line-clamp-2 min-h-10 text-sm leading-5 text-muted">{c.description || "Sin descripción todavía."}</p>
        <div className="mt-auto">
          {member || locked ? (
            // Con la cuenta pendiente se puede mirar, así que se ofrece eso y no un botón apagado.
            <Link href={`/c/${c.slug}`} className={action}>{member ? "Eres parte · Abrir" : "Ver comunidad"}</Link>
          ) : db.ready && !db.meId ? (
            <Link href="/entrar" className={action}>Unirme</Link>
          ) : (
            <button
              type="button"
              className={action}
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setError(await actions.toggleMembership(c.id));
                setBusy(false);
              }}
            >
              Unirme
            </button>
          )}
          <FormError error={error} />
        </div>
      </div>
    </li>
  );
}
