"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { openComments, useOpenComments } from "@/lib/comments-modal";
import { loadComments, useDb } from "@/lib/store";
import { CommentForm, CommentList } from "./comments";
import { PostRow } from "./post-list";

/** La publicación con sus comentarios en una ventana, sin salir de la lista. */
export function CommentsModal() {
  const id = useOpenComments();
  const db = useDb();
  const pathname = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const item = db.showcases.find((s) => s.id === id);
  const author = db.users.find((u) => u.id === item?.authorId);
  const gone = !!id && db.ready && !item; // borrada, oculta o de alguien bloqueado

  useEffect(() => openComments(null), [pathname]);
  useEffect(() => {
    if (gone) openComments(null);
  }, [gone]);
  useEffect(() => {
    if (id) void loadComments(id);
    const el = dialog.current;
    if (!el) return;
    if (!id) el.close();
    else if (!el.open) el.showModal();
  }, [id]);

  return (
    <dialog
      ref={dialog}
      data-comments
      aria-label="Comentarios"
      className="m-auto h-dvh max-h-none w-screen max-w-none flex-col overflow-hidden border-0 bg-bg p-0 text-ink backdrop:bg-ink/50 open:flex sm:h-fit sm:max-h-[88dvh] sm:w-[36rem] sm:rounded-2xl sm:shadow-2xl"
      // Los diálogos de dentro (reportar) también emiten «close»: solo cuenta el propio.
      onClose={(e) => e.target === e.currentTarget && openComments(null)}
      onClick={(e) => e.target === e.currentTarget && openComments(null)}
    >
      {item && (
        <>
          <div className="flex items-center justify-between gap-2 py-1.5 pl-4 pr-2">
            <h2 className="truncate text-base font-semibold">Publicación de {author?.name}</h2>
            <button type="button" aria-label="Cerrar" className="grid size-11 shrink-0 place-items-center rounded-full bg-subtle text-muted hover:text-ink" onClick={() => openComments(null)}>
              <X aria-hidden className="size-5" />
            </button>
          </div>
          <div ref={scroll} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <div className="[&>article]:shadow-none [&>article]:pt-2">
              <PostRow key={item.id} item={item} showCommunity standalone />
            </div>
            <div className="px-4 pb-4 sm:px-5">
              <CommentList item={item} bubbles />
            </div>
          </div>
          <CommentForm
            key={item.id}
            item={item}
            className="p-4"
            onSent={() => requestAnimationFrame(() => scroll.current?.scrollTo({ top: scroll.current.scrollHeight, behavior: "smooth" }))}
          />
        </>
      )}
    </dialog>
  );
}
