"use client";

import Link from "next/link";
import { useQuery } from "@/lib/social";
import { useDb } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import type { User } from "@/lib/types";
import { FollowButton } from "./follow-button";
import { GamerCard } from "./gamer-card";
import { PostList } from "./post-list";
import { Avatar, Cover, Empty } from "./ui";

export function ProfileView({ user }: { user: User }) {
  const db = useDb();
  const counts = useQuery<{ followers_count: number; following_count: number }>(`counts:${user.id}`, () =>
    supabase().from("profiles").select("followers_count,following_count").eq("id", user.id).single(),
  );
  const posts = db.showcases.filter((s) => s.authorId === user.id);
  const communities = db.communities.filter((c) => c.memberIds.includes(user.id));
  const stats = [
    ["Apoyos dados", db.showcases.filter((s) => s.supporterIds.includes(user.id)).length],
    ["Apoyos recibidos", posts.reduce((n, s) => n + s.supporterIds.length, 0)],
    ["Comentarios", db.showcases.reduce((n, s) => n + s.comments.filter((c) => c.authorId === user.id).length, 0)],
  ] as const;

  return (
    <>
      <Cover seed={user.handle} />
      <header>
        <div className="flex items-end justify-between gap-3">
          <span className="-mt-12 rounded-full border-4 border-bg">
            <Avatar name={user.name} className="size-24 text-3xl" />
          </span>
          {user.id === db.meId ? (
            <div className="mt-3 flex gap-2">
              <Link href="/perfil/gamer" className="btn rounded-full">Perfil gamer</Link>
              <Link href="/ajustes" className="btn rounded-full">Editar</Link>
            </div>
          ) : (
            <div className="mt-3"><FollowButton userId={user.id} onChange={counts.reload} /></div>
          )}
        </div>
        <h1 className="mt-3 text-xl font-bold tracking-tight">{user.name}</h1>
        <p className="text-sm text-muted">@{user.handle}</p>
        {counts.data && (
          <p className="mt-2 flex gap-4 text-sm">
            <span><b>{counts.data.followers_count}</b> <span className="text-muted">seguidores</span></span>
            <span><b>{counts.data.following_count}</b> <span className="text-muted">siguiendo</span></span>
          </p>
        )}
        <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {stats.map(([label, value]) => (
            <div key={label} className="flex flex-row-reverse gap-1">
              <dt className="text-muted">{label.toLowerCase()}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <GamerCard userId={user.id} />
      </header>

      {communities.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2">
          {communities.map((c) => <li key={c.id}><Link href={`/c/${c.slug}`} className="btn h-8 rounded-full text-xs">{c.name}</Link></li>)}
        </ul>
      )}

      <h2 className="-mx-4 mt-6 border-b border-line px-4 pb-3 text-sm font-semibold">Publicaciones</h2>
      {posts.length ? <PostList items={posts} showCommunity /> : <Empty text="Sin publicaciones todavía." />}
    </>
  );
}
