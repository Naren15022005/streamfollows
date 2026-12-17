"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { useState } from "react";
import { actions, useDb } from "@/lib/store";
import { Avatar, Empty, FormError, Loading } from "./ui";

export function useCommunity() {
  const { slug } = useParams<{ slug: string }>();
  const db = useDb();
  const community = db.communities.find((c) => c.slug === slug);
  const member = db.meId !== null && !!community?.memberIds.includes(db.meId);
  return { db, community, member };
}

export function CommunityShell({ children }: { children: React.ReactNode }) {
  const { db, community, member } = useCommunity();
  const pathname = usePathname();
  const [error, setError] = useState<string | null>(null);

  if (!community) {
    return db.ready ? <Empty text="No encontramos esa comunidad." href="/comunidades" action="Ver todas" /> : <Loading />;
  }

  const base = `/c/${community.slug}`;
  const tabs = [
    [base, "Vitrina"],
    [`${base}/ronda`, "Ronda"],
    [`${base}/miembros`, `Miembros · ${community.memberIds.length}`],
    [`${base}/reglas`, "Reglas"],
  ];
  const owner = community.ownerId === db.meId;

  return (
    <>
      <header className="flex flex-wrap items-start gap-4">
        <Avatar name={community.name} className="size-12 text-base" />
        <div className="min-w-0 flex-1 basis-48">
          <h1 className="text-xl font-semibold tracking-tight">{community.name}</h1>
          <p className="mt-1 text-sm text-muted">{community.description}</p>
        </div>
        <div className="flex gap-2">
          {!db.meId ? (
            <Link href="/entrar" className="btn btn-primary">Entrar para unirte</Link>
          ) : (
            <>
              {member && <Link href={`${base}/publicar`} className="btn btn-primary">Publicar</Link>}
              {!owner && (
                <button type="button" className={`btn ${member ? "" : "btn-primary"}`} onClick={async () => setError(await actions.toggleMembership(community.id))}>
                  {member ? "Salir" : "Unirme"}
                </button>
              )}
            </>
          )}
        </div>
      </header>
      <FormError error={error} />
      <nav aria-label="Secciones" className="my-6 flex gap-5 overflow-x-auto border-b border-line">
        {tabs.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            className={`-mb-px whitespace-nowrap border-b-2 pb-2.5 text-sm ${pathname === href ? "border-ink font-medium" : "border-transparent text-muted hover:text-ink"}`}
          >
            {label}
          </Link>
        ))}
      </nav>
      {children}
    </>
  );
}
