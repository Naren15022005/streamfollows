"use client";

import { useState } from "react";
import { ArrowLeft, Pencil } from "lucide-react";
import { usePagedPosts } from "./paged-posts";
import Link from "@/components/link";
import { useQuery } from "@/lib/social";
import { useDb } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { SOCIAL, type User } from "@/lib/types";
import { AvatarEditor } from "./avatar-settings";
import { ActionsMenu } from "./actions-menu";
import { FollowButton } from "./follow-button";
import { GamerCard } from "./gamer-card";
import { UserAvatar } from "./media";
import { MessageButton } from "./messages";
import { NetworkLinks } from "./networks";
import { Points } from "./points";
import { PostList } from "./post-list";
import { ProfileEditor } from "./profile-editor";
import { StatsPanel } from "./stats-panel";
import { TagBadges } from "./tags";
import { Empty, hue, Loading } from "./ui";

export function ProfileView({ user, initialTab = "posts" }: { user: User; initialTab?: "posts" | "stats" }) {
  const db = useDb();
  const own = user.id === db.meId;
  const [tab, setTab] = useState<"posts" | "stats" | "edit">(initialTab);
  // La pestaña de editar solo existe desde que se pulsa el lápiz hasta que se confirma.
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(0);
  const openEditor = () => {
    setEditing(true);
    setTab("edit");
  };
  const closeEditor = () => {
    setEditing(false);
    setTab("posts");
    setSaved((n) => n + 1); // vuelve a pedir las redes que se muestran arriba
  };
  const h = hue(user.name);
  const counts = useQuery<{ followers_count: number; following_count: number }>(`counts:${user.id}`, () =>
    supabase().from("profiles").select("followers_count,following_count").eq("id", user.id).single(),
  );
  const { items: posts, more, loading } = usePagedPosts("author_id", user.id);
  const joined = useQuery<{ community_id: string }[]>(`joined:${user.id}`, () => supabase().from("memberships").select("community_id").eq("user_id", user.id).limit(200));
  const communities = db.communities.filter((c) => c.slug !== SOCIAL && joined.data?.some((m) => m.community_id === c.id));
  const totals = useQuery<{ received: number; comments: number; given: number | null }>(`totals:${user.id}:${db.meId}`, async () => {
    const sb = supabase();
    const [received, comments, given] = await Promise.all([
      sb.from("posts").select("support_count").eq("author_id", user.id).limit(1000),
      sb.from("comments").select("id", { count: "exact", head: true }).eq("author_id", user.id),
      user.id === db.meId ? sb.from("post_supports").select("post_id", { count: "exact", head: true }).eq("user_id", user.id) : null,
    ]);
    const error = received.error ?? comments.error ?? given?.error ?? null;
    const sum = (received.data ?? []).reduce((n, r: { support_count: number }) => n + r.support_count, 0);
    return { data: { received: sum, comments: comments.count ?? 0, given: given ? (given.count ?? 0) : null }, error };
  });
  // Los apoyos que diste solo los ves tú.
  const stats = totals.data
    ? [
        ...(totals.data.given === null ? [] : [["Apoyos dados", totals.data.given] as const]),
        ["Apoyos recibidos", totals.data.received] as const,
        ["Comentarios", totals.data.comments] as const,
      ]
    : [];
  // En el perfil propio van dentro de «Estadísticas»; en los ajenos, en la tarjeta.
  const counters = (
        <dl className="grid grid-cols-3 gap-x-4 gap-y-3 sm:flex sm:flex-wrap sm:gap-x-7">
          {[
            ...(counts.data ? ([["Seguidores", counts.data.followers_count], ["Siguiendo", counts.data.following_count]] as const) : []),
            ...stats,
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse justify-end">
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="text-lg font-semibold tabular-nums leading-tight">{value}</dd>
            </div>
          ))}
        </dl>
  );

  return (
    <>
      {/* En móvil la portada llega de borde a borde. */}
      <header className="card relative -mx-3 rounded-none md:mx-0 md:rounded-[0.625rem]">
        {/* Portada con color propio de cada usuario; aún no se puede subir una imagen. */}
        <div aria-hidden className="h-32 sm:h-44 md:rounded-t-[0.625rem]" style={{ background: `linear-gradient(120deg, hsl(${h} 75% 86%), hsl(${(h + 50) % 360} 70% 74%))` }} />
        {!own && (
          <Link href={db.meId ? "/inicio" : "/comunidades"} aria-label="Volver" className="absolute left-1 top-1 grid size-11 place-items-center rounded-full bg-bg/80 backdrop-blur hover:bg-bg">
            <ArrowLeft aria-hidden className="size-5" />
          </Link>
        )}
        <div className="px-4 pb-4 sm:px-5 sm:pb-5">
          <div className="flex flex-wrap items-start gap-x-4">
            {own ? (
              <AvatarEditor me={user} editing={tab === "edit"} className="size-20 text-2xl ring-4 ring-bg sm:size-28 sm:text-3xl" />
            ) : (
              <UserAvatar userId={user.id} name={user.name} className="relative -mt-4 size-20 text-2xl ring-4 ring-bg sm:-mt-8 sm:size-28 sm:text-3xl" />
            )}
            {/* El nombre va a la altura de la foto; en pantallas estrechas los botones bajan. */}
            <div className="min-w-40 flex-1 pt-1">
              <h1 className="truncate text-xl font-bold leading-10 tracking-tight">{user.name}</h1>
              <p className="flex flex-wrap gap-2"><TagBadges tags={user.tags} /></p>
            </div>
            {user.id === db.meId ? (
              <div className="ml-auto flex flex-wrap justify-end gap-2 pt-1">
                {user.tags.includes("gamer") && <Link href="/perfil/gamer" className="btn rounded-full">Perfil gamer</Link>}
                <button type="button" aria-label="Editar perfil" title="Editar perfil" aria-pressed={tab === "edit"} onClick={openEditor} className="btn size-10 rounded-full p-0"><Pencil aria-hidden className="size-5" strokeWidth={1.75} /></button>
              </div>
            ) : (
              <div className="ml-auto flex items-center gap-2 pt-1"><MessageButton userId={user.id} handle={user.handle} /><FollowButton userId={user.id} onChange={counts.reload} /><ActionsMenu target={{ p_user: user.id }} authorId={user.id} /></div>
            )}
          </div>
            {!own && <div className="mt-4">{counters}</div>}
          <NetworkLinks key={saved} userId={user.id} />
          {user.id === db.meId && <Points />}
          <GamerCard userId={user.id} />
        </div>
      </header>

      {communities.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {communities.map((c) => <li key={c.id}><Link href={`/c/${c.slug}`} className="btn h-8 rounded-full text-xs">{c.name}</Link></li>)}
        </ul>
      )}

      {own ? (
        <div role="group" aria-label="Secciones del perfil" className="flex gap-5 sm:gap-8 border-b border-ink/10 px-4">
          {([["posts", "Publicaciones"], ["stats", "Estadísticas"], ...(editing ? [["edit", "Editar perfil"] as const] : [])] as const).map(([key, label]) => (
            <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)} className={`relative -mb-px min-h-11 whitespace-nowrap text-[15px] transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-t-full after:bg-ink ${tab === key ? "font-semibold text-ink" : "font-medium text-muted after:scale-x-0 hover:text-ink"}`}>
              {label}
            </button>
          ))}
        </div>
      ) : (
        <h2 className="px-1 pt-3 text-sm font-semibold">Publicaciones</h2>
      )}
      {own && tab === "edit" ? (
        <ProfileEditor me={user} onDone={closeEditor} />
      ) : own && tab === "stats" ? (
        <>
          <div className="card p-4">{counters}</div>
          <StatsPanel me={user.id} />
        </>
      ) : (
        <>
          {loading ? <Loading /> : posts.length ? <PostList items={posts} showCommunity /> : <Empty text="Sin publicaciones todavía." />}
          {more}
        </>
      )}
    </>
  );
}
