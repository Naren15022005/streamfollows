"use client";

import { UserAvatar } from "@/components/media";
import { PendingLock } from "@/components/pending";
import Link from "@/components/link";
import { useEffect, useRef, useState } from "react";
import { ActionsMenu } from "@/components/actions-menu";
import { useCommunity } from "@/components/community-shell";
import { Empty, FormError, Loading, timeAgo } from "@/components/ui";
import { mutate, useQuery, useRealtime } from "@/lib/social";
import { supabase } from "@/lib/supabase";

type Message = { id: string; author_id: string; body: string; created_at: string; author: { username: string } | null };

function Room({ communityId, me, canModerate }: { communityId: string; me: string; canModerate: boolean }) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const { data, error: loadError, reload } = useQuery<Message[]>(`chat:${communityId}`, () =>
    supabase()
      .from("messages")
      .select("id,author_id,body,created_at,author:profiles!messages_author_id_fkey(username)")
      .eq("community_id", communityId)
      .order("created_at", { ascending: false })
      .limit(100),
  );
  useRealtime("messages", `community_id=eq.${communityId}`, reload);

  const newest = data?.[0]?.id;
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [newest]);

  if (loadError) return <FormError error={loadError} />;
  if (!data) return <Loading />;

  return (
    <div className="card flex h-[45vh] min-h-64 flex-col p-4 sm:h-[60vh]">
      <ul className="flex-1 space-y-4 overflow-y-auto py-4" aria-live="polite">
        {data.length === 0 && <li className="py-8 text-center text-sm text-muted">Nadie ha escrito todavía.</li>}
        {[...data].reverse().map((m) => {
          const name = m.author ? `@${m.author.username}` : "Alguien";
          return (
            <li key={m.id} className="group flex gap-3">
              <UserAvatar userId={m.author_id} name={name} className="size-8 text-xs" />
              <div className="min-w-0 flex-1 text-sm">
                <p>
                  <Link href={`/u/${m.author?.username}`} className="font-semibold hover:underline">{name}</Link>{" "}
                  <span className="text-xs text-muted">{timeAgo(Date.parse(m.created_at))}</span>
                  {(m.author_id === me || canModerate) && (
                    <button type="button" className="ml-2 text-xs text-muted underline hover:text-danger" onClick={async () => { setError(await mutate("remove_message", { p_message: m.id })); reload(); }}>
                      Borrar
                    </button>
                  )}
                </p>
                <p className="whitespace-pre-wrap break-words">{m.body}</p>
              </div>
              <ActionsMenu target={{ p_message: m.id }} authorId={m.author_id} />
            </li>
          );
        })}
        <div ref={bottom} />
      </ul>
      <FormError error={error} />
      <PendingLock><form
        className="flex gap-2 pt-3"
        onSubmit={async (e) => {
          e.preventDefault();
          const body = text.trim();
          if (!body) return;
          const err = await mutate("send_message", { p_community: communityId, p_body: body });
          setError(err);
          if (!err) {
            setText("");
            reload();
          }
        }}
      >
        <input className="field rounded-full" aria-label="Mensaje" maxLength={2000} placeholder="Escribe un mensaje" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn btn-primary rounded-full px-5">Enviar</button>
      </form></PendingLock>
    </div>
  );
}

export default function Chat() {
  const { db, community, member } = useCommunity();
  if (!community) return null;
  if (!member) return <Empty text="Únete a la comunidad para ver y escribir en el chat." />;
  return <Room communityId={community.id} me={db.meId!} canModerate={community.ownerId === db.meId} />;
}
