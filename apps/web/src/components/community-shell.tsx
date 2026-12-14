"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { useState } from "react";
import { actions, useDb } from "@/lib/store";
import { Avatar, Cover, DemoBadge, Empty, FormError, Loading } from "./ui";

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
      <Cover seed={community.slug} />
      <header>
        <div className="flex items-end justify-between gap-3">
          <span className="-mt-10 rounded-full border-4 border-bg">
            <Avatar name={community.name} className="size-20 text-2xl" />
          </span>
          <div className="flex gap-2 pt-3">
            {!db.meId ? (
              <Link href="/entrar" className="btn btn-primary rounded-full">Entrar para unirte</Link>
            ) : (
              !owner && (
                <button type="button" className={`btn rounded-full px-5 ${member ? "" : "btn-primary"}`} onClick={async () => setError(await actions.toggleMembership(community.id))}>
                  {member ? "Salir" : "Unirme"}
                </button>
              )
            )}
          </div>
        </div>
        <h1 className="mt-3 flex items-center gap-2 text-xl font-bold tracking-tight">{community.name} {community.demo && <DemoBadge />}</h1>
        <p className="mt-1 text-sm text-muted">{community.description}</p>
        <p className="mt-2 text-sm">
          <span className="font-semibold">{community.memberIds.length}</span> <span className="text-muted">{community.memberIds.length === 1 ? "miembro" : "miembros"}</span>
        </p>
      </header>
      <FormError error={error} />
      <nav aria-label="Secciones" className="-mx-4 mt-3 grid grid-cols-5 border-b border-line">
        {tabs.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            className="flex justify-center hover:bg-subtle"
          >
            <span className={`border-b-[3px] py-3 text-sm ${pathname === href ? "border-accent font-semibold" : "border-transparent text-muted"}`}>{label}</span>
          </Link>
        ))}
      </nav>
      {children}
    </>
  );
}
