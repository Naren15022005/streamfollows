"use client";

import Link from "@/components/link";
import { UserAvatar } from "@/components/media";
import { useEffect } from "react";
import { Empty, FormError, Loading, timeAgo } from "@/components/ui";
import { mutate, useQuery, useRealtime } from "@/lib/social";
import { useDb } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { PLATFORMS, type Platform } from "@/lib/types";

type Row = {
  id: string; kind: "comment" | "support" | "follow" | "lfg_request" | "lfg_accepted" | "platform_post"; post_id: string | null; created_at: string; read_at: string | null;
  actor: { username: string } | null;
};

const TEXT = {
  comment: "comentó tu publicación",
  support: "apoyó tu publicación",
  follow: "empezó a seguirte",
  lfg_request: "quiere unirse a tu grupo",
  lfg_accepted: "te aceptó en su grupo",
  platform_post: "publicó en",
};

export function NotificationList({ me, bare = false }: { me: string; bare?: boolean }) {
  const db = useDb();
  const { data, error, reload } = useQuery<Row[]>(`notifications:${me}`, () =>
    supabase()
      .from("notifications")
      .select("id,kind,post_id,created_at,read_at,actor:profiles!notifications_actor_id_fkey(username)")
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
    <ul className={bare ? "divide-y divide-ink/10" : "space-y-2"}>
      {data.map((n) => {
        const name = n.actor ? `@${n.actor.username}` : "Alguien";
        const href = n.post_id ? `/p/${n.post_id}` : n.kind === "follow" ? `/u/${n.actor?.username}` : "/grupos";
        return (
          <li key={n.id} className={bare ? "" : "card overflow-hidden"}>
            <Link href={href} className={`flex gap-3 px-4 py-4 hover:bg-subtle ${n.read_at ? "" : "bg-accent-soft"}`}>
              <UserAvatar handle={n.actor?.username} name={name} />
              <span className="min-w-0 text-sm">
                <span className="font-semibold">{name}</span> {TEXT[n.kind]}
                {n.kind === "platform_post" && ` ${PLATFORMS[db.showcases.find((s) => s.id === n.post_id)?.platform as Platform]?.label ?? "una red que usas"}`}
                <span className="block text-xs text-muted">{timeAgo(Date.parse(n.created_at))}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
