"use client";

import { Heart, HeartHandshake, MessageCircle, PenSquare, UserPlus, Users } from "lucide-react";
import { useState } from "react";
import Link from "@/components/link";
import { Empty, FormError, Loading, timeAgo } from "@/components/ui";
import { errorMessage } from "@/lib/errors";
import { useQuery } from "@/lib/social";
import { supabase } from "@/lib/supabase";

type Item = {
  kind: "post" | "comment" | "like" | "support" | "follow" | "join";
  at: string;
  post_id: string | null;
  title: string | null;
  username: string | null;
  community_slug: string | null;
  community_name: string | null;
};

const PAGE = 30;
const KINDS = {
  post: ["Publicaste", PenSquare],
  comment: ["Comentaste en", MessageCircle],
  like: ["Te gustó", Heart],
  support: ["Apoyaste", HeartHandshake],
  follow: ["Empezaste a seguir a", UserPlus],
  join: ["Te uniste a", Users],
} as const;

function Target({ item }: { item: Item }) {
  if (item.kind === "follow") {
    return item.username ? <Link href={`/u/${item.username}`} className="font-medium hover:underline">@{item.username}</Link> : <>una cuenta que ya no está</>;
  }
  if (item.kind === "join") {
    return item.community_slug ? <Link href={`/c/${item.community_slug}`} className="font-medium hover:underline">{item.community_name}</Link> : <>una comunidad</>;
  }
  return item.title && item.post_id ? (
    <Link href={`/p/${item.post_id}`} className="font-medium hover:underline">«{item.title}»</Link>
  ) : (
    <>una publicación que ya no está visible</>
  );
}

export function ActivityList({ bare = false }: { bare?: boolean }) {
  const first = useQuery<Item[]>("activity", () => supabase().rpc("my_activity", { p_limit: PAGE }));
  const [older, setOlder] = useState<{ items: Item[]; done: boolean }>({ items: [], done: false });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (first.error) return <FormError error={first.error} />;
  if (!first.data) return <Loading />;
  const items = [...first.data, ...older.items];
  if (!items.length) return <Empty text="Todavía no tienes actividad." href="/comunidades" action="Explorar" />;

  return (
    <>
      <ul className={bare ? "divide-y divide-ink/10" : "space-y-2"}>
        {items.map((item) => {
          const [label, Icon] = KINDS[item.kind];
          return (
            <li key={`${item.kind}:${item.at}:${item.post_id ?? item.username ?? item.community_slug}`} className={`flex gap-3 p-4 ${bare ? "" : "card"}`}>
              <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-muted" />
              <p className="min-w-0 flex-1 break-words text-sm">{label} <Target item={item} /></p>
              <time className="shrink-0 text-xs text-muted" dateTime={item.at}>{timeAgo(Date.parse(item.at))}</time>
            </li>
          );
        })}
      </ul>
      <FormError error={error} />
      {first.data.length === PAGE && !older.done && (
        <div className="py-4 text-center">
          <button
            type="button"
            className="btn rounded-full"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const { data, error } = await supabase().rpc("my_activity", { p_before: items[items.length - 1].at, p_limit: PAGE });
              setBusy(false);
              if (error) return setError(errorMessage(error));
              const next = data as Item[];
              setError(null);
              setOlder((o) => ({ items: [...o.items, ...next], done: next.length < PAGE }));
            }}
          >
            Ver más
          </button>
        </div>
      )}
    </>
  );
}
