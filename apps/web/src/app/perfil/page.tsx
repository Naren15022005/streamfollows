"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { actions, useDb } from "@/lib/store";

export default function Profile() {
  const router = useRouter();
  const db = useDb();
  const me = db.users.find((u) => u.id === db.meId);

  if (!me) {
    return db.ready ? (
      <p><Link href="/entrar" className="underline">Entra</Link> para ver tu perfil.</p>
    ) : (
      <p className="text-muted">Cargando…</p>
    );
  }

  const mine = db.showcases.filter((s) => s.authorId === me.id);
  const communities = db.communities.filter((c) => c.memberIds.includes(me.id));
  const stats = [
    { label: "Apoyos dados", value: db.showcases.filter((s) => s.supporterIds.includes(me.id)).length },
    { label: "Apoyos recibidos", value: mine.reduce((n, s) => n + s.supporterIds.length, 0) },
    { label: "Comentarios", value: db.showcases.reduce((n, s) => n + s.comments.filter((c) => c.authorId === me.id).length, 0) },
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="flex items-center gap-4">
        <div aria-hidden className="grid size-16 shrink-0 place-items-center rounded-full bg-brand font-display text-2xl font-extrabold text-brand-ink">
          {me.name[0].toUpperCase()}
        </div>
        <div>
          <h1 className="font-display text-2xl font-extrabold">{me.name}</h1>
          <p className="text-muted">@{me.handle}</p>
        </div>
        <button
          type="button"
          className="btn ml-auto"
          onClick={() => {
            actions.signOut();
            router.push("/");
          }}
        >
          Salir
        </button>
      </header>
      <dl className="grid grid-cols-3 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="card">
            <dt className="text-xs text-muted">{s.label}</dt>
            <dd className="font-display text-3xl font-extrabold">{s.value}</dd>
          </div>
        ))}
      </dl>
      <section className="card">
        <h2 className="font-display text-lg font-bold">Tus comunidades</h2>
        {communities.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Aún ninguna. <Link href="/comunidades" className="underline">Explora</Link></p>
        ) : (
          <ul className="mt-2 space-y-1">
            {communities.map((c) => (
              <li key={c.id}><Link href={`/c/${c.slug}`} className="underline">{c.name}</Link></li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
