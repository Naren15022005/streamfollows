"use client";

import { useCommunity } from "@/components/community-shell";
import { usePagedPosts } from "@/components/paged-posts";
import { PostList } from "@/components/post-list";
import { Empty, Loading } from "@/components/ui";

export default function Round() {
  const { db, community, member } = useCommunity();
  const { items, more, loading } = usePagedPosts("community_id", community?.id ?? "");
  if (!community) return null;
  if (!member) {
    const total = items.length;
    return (
      <div className="card p-5 text-sm">
        <h2 className="font-semibold">Qué hay en la ronda</h2>
        <p className="mt-2 text-muted">
          La ronda es tu lista de pendientes: lo que comparten los demás y aún no has apoyado. Abres cada enlace, esperas 20 segundos y marcas «Apoyar».
        </p>
        <p className="mt-3">
          <b>{total}</b> <span className="text-muted">{total === 1 ? "publicación espera" : "publicaciones esperan"} en esta comunidad. Únete para empezar.</span>
        </p>
      </div>
    );
  }

  if (loading) return <Loading />;
  const me = db.meId!;
  const others = items.filter((s) => s.authorId !== me);
  const pending = others.filter((s) => !s.supportedByMe);
  const done = others.length - pending.length;
  if (!others.length) {
    return <Empty text="Todavía no hay nada que apoyar. Cuando otras personas publiquen aquí, sus enlaces aparecerán en tu ronda." />;
  }

  return (
    <>
      <div className="card p-4">
        <p className="flex justify-between text-sm">
          <span className="font-medium">Tu avance</span>
          <span className="text-muted">{done} de {others.length}</span>
        </p>
        <div role="progressbar" aria-label="Avance de la ronda" aria-valuemin={0} aria-valuemax={others.length} aria-valuenow={done} className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full bg-accent" style={{ width: `${(done / others.length) * 100}%` }} />
        </div>
      </div>
      {pending.length ? <PostList items={pending} /> : <Empty text="Ronda completada. No te queda nada pendiente." />}
      {more}
    </>
  );
}
