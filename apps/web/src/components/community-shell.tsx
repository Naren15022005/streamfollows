"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { useState } from "react";
import { actions, useDb } from "@/lib/store";
import { Avatar, DemoBadge, Empty, FormError, Loading } from "./ui";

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
    [`${base}/chat`, "Chat"],
    [`${base}/ronda`, "Ronda"],
    [`${base}/miembros`, "Miembros"],
    [`${base}/reglas`, "Reglas"],
  ];
  const owner = community.ownerId === db.meId;

  return (
    <>
      <header className="flex flex-wrap items-center gap-4 pt-8">
        <Avatar name={community.name} className="size-16 text-xl" />
        <div className="min-w-0 flex-1 basis-40">
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-semibold tracking-tight">{community.name} {community.demo && <DemoBadge />}</h1>
          <p className="text-sm text-muted">{community.memberIds.length} {community.memberIds.length === 1 ? "miembro" : "miembros"}</p>
        </div>
        {!db.meId ? (
          <Link href="/entrar" className="btn btn-primary rounded-full px-5">Unirme</Link>
        ) : (
          !owner && (
            <button type="button" className={`btn rounded-full px-5 ${member ? "" : "btn-primary"}`} onClick={async () => setError(await actions.toggleMembership(community.id))}>
              {member ? "Salir" : "Unirme"}
            </button>
          )
        )}
        <p className="w-full text-[15px] leading-relaxed text-muted">{community.description}</p>
      </header>
      <FormError error={error} />
      <nav aria-label="Secciones" className="-mx-4 mt-4 flex gap-6 overflow-x-auto border-b border-line px-4">
        {tabs.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            className="flex shrink-0 hover:text-ink"
          >
            <span className={`border-b-[3px] py-3 text-sm ${pathname === href ? "border-accent font-semibold" : "border-transparent text-muted"}`}>{label}</span>
          </Link>
        ))}
      </nav>
      {children}
    </>
  );
}
