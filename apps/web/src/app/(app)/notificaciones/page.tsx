"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Guard } from "@/components/guard";
import { Avatar, Empty, FormError, Loading, PageTitle, timeAgo } from "@/components/ui";
import { mutate, useQuery, useRealtime } from "@/lib/social";
import { supabase } from "@/lib/supabase";

type Row = {
  id: string; kind: "comment" | "support" | "follow" | "lfg_request" | "lfg_accepted"; post_id: string | null; created_at: string; read_at: string | null;
  actor: { username: string; display_name: string } | null;
};

const TEXT = {
  comment: "comentó tu publicación",
  support: "apoyó tu publicación",
  follow: "empezó a seguirte",
  lfg_request: "quiere unirse a tu grupo",
  lfg_accepted: "te aceptó en su grupo",
};

function List({ me }: { me: string }) {
  const { data, error, reload } = useQuery<Row[]>(`notifications:${me}`, () =>
    supabase()
      .from("notifications")
      .select("id,kind,post_id,created_at,read_at,actor:profiles!notifications_actor_id_fkey(username,display_name)")
      .order("created_at", { ascending: false })
      .limit(60),
  );
  useRealtime("notifications", `user_id=eq.${me}`, reload);

  const unread = data?.some((n) => !n.read_at);
  useEffect(() => {
    if (unread) mutate("mark_notifications_read");
  }, [unread]);

  if (error) return <FormError error={error} />;
  if (!data) return <Loading />;
  if (!data.length) return <Empty text="Cuando alguien te apoye, comente o te siga, lo verás aquí." />;

  return (
    <ul className="-mx-4 divide-y divide-line">
      {data.map((n) => {
        const name = n.actor?.display_name || n.actor?.username || "Alguien";
        const href = n.post_id ? `/p/${n.post_id}` : n.kind === "follow" ? `/u/${n.actor?.username}` : "/grupos";
        return (
          <li key={n.id}>
            <Link href={href} className={`flex gap-3 px-4 py-4 hover:bg-subtle ${n.read_at ? "" : "bg-accent-soft"}`}>
              <Avatar name={name} />
              <span className="min-w-0 text-sm">
                <span className="font-semibold">{name}</span> {TEXT[n.kind]}
                <span className="block text-xs text-muted">{timeAgo(Date.parse(n.created_at))}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function Notifications() {
  return (
    <Guard>
      {(me) => (
        <>
          <PageTitle title="Notificaciones" />
          <List me={me.id} />
        </>
      )}
    </Guard>
  );
}
