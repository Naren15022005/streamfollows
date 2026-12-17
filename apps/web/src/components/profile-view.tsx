"use client";

import Link from "next/link";
import { useDb } from "@/lib/store";
import type { User } from "@/lib/types";
import { PostList } from "./post-list";
import { Avatar, Empty } from "./ui";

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
      <header className="flex items-center gap-4">
        <Avatar name={user.name} className="size-14 text-lg" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-semibold tracking-tight">{user.name}</h1>
          <p className="text-sm text-muted">@{user.handle}</p>
        </div>
        {user.id === db.meId && <Link href="/ajustes" className="btn">Editar</Link>}
      </header>

      <dl className="panel mt-6 grid grid-cols-3 divide-x divide-line">
        {stats.map(([label, value]) => (
          <div key={label} className="p-4">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      {communities.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-2">
          {communities.map((c) => <li key={c.id}><Link href={`/c/${c.slug}`} className="btn">{c.name}</Link></li>)}
        </ul>
      )}

      <h2 className="mb-3 mt-8 text-sm font-semibold">Publicaciones</h2>
      {posts.length ? <PostList items={posts} showCommunity /> : <Empty text="Sin publicaciones todavía." />}
    </>
  );
}
