"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState } from "react";
import { useQuery } from "@/lib/social";
import { actions, useDb } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { SOCIAL, type Community, type Tag } from "@/lib/types";
import { FollowButton } from "./follow-button";
import Link from "./link";
import { UserAvatar } from "./media";
import { PendingLock } from "./pending";
import { Avatar, FormError } from "./ui";

type Person = { id: string; username: string; tags: Tag[] | null; shared_communities: number; shared_networks: number };

/** Tarjeta vertical del carrusel. */
const Slide = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <li aria-label={label} className="card flex w-40 shrink-0 snap-start flex-col items-center gap-2 p-4 text-center">
    {children}
  </li>
);

function PersonCard({ person }: { person: Person }) {
  const name = `@${person.username}`;
  const reason = person.shared_communities ? `${person.shared_communities} en común` : person.shared_networks ? "Usa tus redes" : "Nuevo para ti";
  return (
    <Slide label={`Persona: ${name}`}>
      <Link href={`/u/${person.username}`} className="flex w-full flex-col items-center gap-2">
        <UserAvatar userId={person.id} name={name} className="size-16 text-lg" />
        <span className="w-full">
          <span className="block truncate text-sm font-semibold hover:underline">{name}</span>
          <span className="block truncate text-xs text-muted">{reason}</span>
        </span>
      </Link>
      <div className="mt-auto flex justify-center"><FollowButton userId={person.id} compact /></div>
    </Slide>
  );
}

function CommunityCard({ community }: { community: Community }) {
  const { meId } = useDb();
  const [error, setError] = useState<string | null>(null);
  const member = !!meId && community.memberIds.includes(meId);
  const count = community.memberCount;
  const action = "btn h-8 rounded-full px-4 text-xs";
  return (
    <Slide label={`Comunidad: ${community.name}`}>
      <Link href={`/c/${community.slug}`} className="flex w-full flex-col items-center gap-2">
        <Avatar name={community.name} className="size-16 text-lg" />
        <span className="w-full">
          <span className="block truncate text-sm font-semibold hover:underline">{community.name}</span>
          <span className="block truncate text-xs text-muted">{count} {count === 1 ? "persona" : "personas"}</span>
        </span>
      </Link>
      <div className="mt-auto flex justify-center">
        {member ? (
          <Link href={`/c/${community.slug}`} className={action}>Ver</Link>
        ) : (
          <PendingLock>
            <button type="button" className={`${action} btn-primary`} onClick={async () => setError(await actions.toggleMembership(community.id))}>Unirme</button>
          </PendingLock>
        )}
      </div>
      <FormError error={error} />
    </Slide>
  );
}

/** Sección «Sugerencias»: tarjetas que se desplazan en horizontal. */
function Carousel({ children }: { children: React.ReactNode }) {
  const track = useRef<HTMLUListElement>(null);
  const move = (direction: 1 | -1) => track.current?.scrollBy({ left: direction * track.current.clientWidth * 0.8, behavior: "smooth" });
  const arrow = "hidden size-8 place-items-center rounded-full hover:bg-bg sm:grid";
  return (
    <section aria-label="Sugerencias" className="space-y-2">
      <div className="flex items-center justify-between gap-3 px-1">
        <h2 className="text-sm font-semibold">Sugerencias</h2>
        <div className="flex gap-1.5">
          <button type="button" aria-label="Sugerencias anteriores" className={arrow} onClick={() => move(-1)}>
            <ChevronLeft aria-hidden className="size-4" />
          </button>
          <button type="button" aria-label="Más sugerencias" className={arrow} onClick={() => move(1)}>
            <ChevronRight aria-hidden className="size-4" />
          </button>
        </div>
      </div>
      <ul ref={track} className="flex snap-x gap-3 overflow-x-auto pb-1 [scrollbar-width:none]">
        {children}
      </ul>
    </section>
  );
}

/** Número estable entre 0 y 1 para una semilla y una clave. */
function random(seed: number, key: string) {
  let h = Math.floor(seed * 2 ** 31);
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 2654435761);
  h ^= h >>> 15;
  return (Math.imul(h, 2246822519) >>> 0) / 2 ** 32;
}

/**
 * Intercala entre las publicaciones el carrusel de sugerencias.
 * Orden y posición cambian en cada visita y no se mueven mientras la lista está en pantalla.
 */
export function useDiscover() {
  const db = useDb();
  const [seed] = useState(() => Math.random());
  // Se fija al entrar: unirse no hace desaparecer la tarjeta.
  const [candidates] = useState(() =>
    db.communities.filter((c) => c.slug !== SOCIAL && db.meId && !c.memberIds.includes(db.meId)).map((c) => c.id),
  );
  const people = useQuery<Person[]>(db.meId ? `suggest:${db.meId}` : null, () => supabase().rpc("suggest_people", { p_limit: 8 }));

  const slides = [
    ...(people.data ?? []).map((p) => ({ key: p.id, node: <PersonCard key={p.id} person={p} /> })),
    ...db.communities.filter((c) => candidates.includes(c.id)).map((c) => ({ key: c.id, node: <CommunityCard key={c.id} community={c} /> })),
  ].sort((a, b) => random(seed, a.key) - random(seed, b.key));

  /** Lo que va detrás de cada publicación, por posición. */
  return (posts: number): React.ReactNode[][] => {
    const slots: React.ReactNode[][] = Array.from({ length: Math.max(posts, 1) }, () => []);
    const last = slots.length - 1;
    // El carrusel, tras 1 a 4 publicaciones.
    const at = Math.min(Math.floor(random(seed, "first") * 4), last);
    if (slides.length) slots[at].push(<Carousel key="sugerencias">{slides.map((s) => s.node)}</Carousel>);
    return slots;
  };
}
