"use client";

import Link from "next/link";
import { useDb } from "@/lib/store";
import type { User } from "@/lib/types";
import { PostList } from "./post-list";
import { Avatar, Cover, Empty } from "./ui";

export function ProfileView({ user }: { user: User }) {
  const db = useDb();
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
          {user.id === db.meId && <Link href="/ajustes" className="btn mt-3 rounded-full">Editar perfil</Link>}
        </div>
        <h1 className="mt-3 text-xl font-bold tracking-tight">{user.name}</h1>
        <p className="text-sm text-muted">@{user.handle}</p>
        <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          {stats.map(([label, value]) => (
            <div key={label} className="flex flex-row-reverse gap-1">
              <dt className="text-muted">{label.toLowerCase()}</dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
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
