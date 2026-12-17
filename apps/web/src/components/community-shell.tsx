"use client";

import { PendingLock } from "./pending";
import Link from "@/components/link";
import { useParams, usePathname } from "next/navigation";
import { useState } from "react";
import { actions, useDb } from "@/lib/store";
import { SOCIAL } from "@/lib/types";
import { TagBadges } from "./tags";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { Avatar, BackHeader, Empty, FormError, hue, Loading } from "./ui";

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

  if (community?.slug === SOCIAL) return <Empty text="Este espacio es el muro Social." href="/inicio" action="Ir a Social" />;
  if (!community) {
    return db.ready ? <Empty text="No encontramos esa comunidad." href="/comunidades" action="Ver todas" /> : <Loading />;
  }

  const base = `/c/${community.slug}`;
  const tabs = [
    [base, "Vitrina"],
    [`${base}/ronda`, "Ronda"],
    [`${base}/miembros`, "Miembros"],
    [`${base}/reglas`, "Reglas"],
  ];
  const owner = community.ownerId === db.meId;
  const h = hue(community.name);

  // El chat del grupo se abre desde Mensajes: solo lleva su cabecera y la sala.
  if (pathname === `${base}/chat`) {
    return (
      <>
        <BackHeader title={community.name} href="/mensajes" />
        {children}
      </>
    );
  }

  return (
    <>
      {/* Mismo diseño que el perfil: portada de color, foto encima y pestañas con subrayado. */}
      <header className="card relative -mx-3 rounded-none md:mx-0 md:rounded-[0.625rem]">
        <div aria-hidden className="h-32 sm:h-44 md:rounded-t-[0.625rem]" style={{ background: `linear-gradient(120deg, hsl(${h} 75% 86%), hsl(${(h + 50) % 360} 70% 74%))` }} />
        <Link href="/comunidades" aria-label="Volver" className="absolute left-1 top-1 grid size-11 place-items-center rounded-full bg-bg/80 backdrop-blur hover:bg-bg">
          <ArrowLeft aria-hidden className="size-5" />
        </Link>
        <div className="px-4 pb-4 sm:px-5 sm:pb-5">
          <div className="flex flex-wrap items-start gap-x-4">
            <Avatar name={community.name} className="relative -mt-4 size-20 text-2xl ring-4 ring-bg sm:-mt-8 sm:size-28 sm:text-3xl" />
            <div className="min-w-40 flex-1 pt-1">
              <h1 className="truncate text-xl font-bold leading-10 tracking-tight">{community.name}</h1>
              <p className="flex flex-wrap items-center gap-2"><TagBadges tags={community.tags} /></p>
            </div>
            <div className="ml-auto flex flex-wrap items-center justify-end gap-2 pt-1">
              {member && (
                <Link href={`${base}/chat`} aria-label="Chat del grupo" title="Chat del grupo" className="btn size-10 rounded-full p-0">
                  <MessageCircle aria-hidden className="size-5" strokeWidth={1.75} />
                </Link>
              )}
              {!db.meId ? (
                <Link href="/entrar" className="btn btn-primary rounded-full px-5">Unirme</Link>
              ) : (
                !owner && (
                  <PendingLock><button type="button" className={`btn rounded-full px-5 ${member ? "" : "btn-primary"}`} onClick={async () => setError(await actions.toggleMembership(community.id))}>
                    {member ? "Salir" : "Unirme"}
                  </button></PendingLock>
                )
              )}
            </div>
          </div>
          <p className="mt-3 text-sm text-muted">{community.memberCount} {community.memberCount === 1 ? "miembro" : "miembros"}</p>
          <p className="mt-2 text-[15px] leading-relaxed text-muted">{community.description}</p>
        </div>
      </header>
      <FormError error={error} />
      <nav aria-label="Secciones" className="flex gap-5 overflow-x-auto overflow-y-hidden [scrollbar-width:none] border-b border-ink/10 px-4 sm:gap-8">
        {tabs.map(([href, label]) => (
          <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined} className={`relative -mb-px grid min-h-11 place-items-center whitespace-nowrap text-[15px] transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-t-full after:bg-ink ${pathname === href ? "font-semibold text-ink" : "font-medium text-muted after:scale-x-0 hover:text-ink"}`}>
            {label}
          </Link>
        ))}
      </nav>
      {children}
    </>
  );
}
