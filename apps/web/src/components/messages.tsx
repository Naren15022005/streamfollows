"use client";

import { MessageCircle } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { errorMessage } from "@/lib/errors";
import { mutate, useQuery, useRealtime } from "@/lib/social";
import { useDb, useUser } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { SOCIAL, type User } from "@/lib/types";
import { ActionsMenu, ReportDialog } from "./actions-menu";
import Link from "./link";
import { UserAvatar } from "./media";
import { PendingLock } from "./pending";
import { Avatar, BackHeader, Empty, FormError, Loading, timeAgo } from "./ui";

type Conversation = {
  user_id: string;
  username: string;
  last_body: string;
  last_sender_id: string;
  last_at: string;
  unread: number;
};

/** Bandeja de la persona con sesión; se actualiza al llegar o leerse mensajes. */
export function useConversations(meId: string | null, scope = "") {
  const query = useQuery<Conversation[]>(meId ? `dms:${meId}:${scope}` : null, () => supabase().rpc("my_conversations"));
  useRealtime("direct_messages", meId ? "*" : null, query.reload);
  return query;
}

type GroupMessage = { community_id: string; body: string; created_at: string; author_id: string; author: { username: string } | null };

/** Último mensaje de cada comunidad a la que perteneces (el chat del grupo). */
function useGroupChats(meId: string) {
  const db = useDb();
  const groups = db.communities.filter((c) => c.slug !== SOCIAL && c.memberIds.includes(meId));
  const ids = groups.map((c) => c.id);
  const last = useQuery<GroupMessage[]>(ids.length ? `groups-last:${meId}:${ids.join(",")}` : null, () =>
    supabase()
      .from("messages")
      .select("community_id,body,created_at,author_id,author:profiles!messages_author_id_fkey(username)")
      .in("community_id", ids)
      .order("created_at", { ascending: false })
      .limit(200),
  );
  useRealtime("messages", ids.length ? "*" : null, last.reload);
  return groups.map((c) => ({ community: c, last: last.data?.find((m) => m.community_id === c.id) ?? null }));
}

export function Inbox({ me, bare = false }: { me: User; bare?: boolean }) {
  const { data, error } = useConversations(me.id, "bandeja");
  const groups = useGroupChats(me.id);
  if (error) return <FormError error={error} />;
  if (!data) return <Loading />;
  if (!data.length && !groups.length) {
    return <Empty text="Aún no tienes mensajes. Abre el perfil de alguien y toca «Mensaje», o únete a una comunidad para tener su chat de grupo aquí." />;
  }
  const rows = [
    ...data.map((c) => ({ key: c.user_id, at: Date.parse(c.last_at), href: `/mensajes/${c.username}`, unread: Number(c.unread), kind: "dm" as const, c })),
    ...groups.map((g) => ({ key: g.community.id, at: g.last ? Date.parse(g.last.created_at) : 0, href: `/c/${g.community.slug}/chat`, unread: 0, kind: "group" as const, g })),
  ].sort((x, y) => y.at - x.at);
  return (
    <ul className={bare ? "divide-y divide-ink/10" : "space-y-2"}>
      {rows.map((row) => {
        const group = row.kind === "group";
        const name = group ? row.g.community.name : `@${row.c.username}`;
        const preview = group
          ? row.g.last ? `${row.g.last.author_id === me.id ? "Tú" : `@${row.g.last.author?.username ?? "alguien"}`}: ${row.g.last.body}` : "Chat del grupo"
          : `${row.c.last_sender_id === me.id ? "Tú: " : ""}${row.c.last_body}`;
        return (
          <li key={row.key} className={bare ? "" : "card"}>
            <Link href={row.href} className={`flex items-center gap-3 p-4 hover:bg-subtle ${bare ? "" : "rounded-[0.625rem]"}`}>
              {group ? <Avatar name={name} /> : <UserAvatar userId={row.c.user_id} name={name} />}
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="truncate text-sm font-semibold">{name}</span>
                    {group && <span className="shrink-0 rounded bg-subtle px-1.5 text-[11px] text-muted">Grupo</span>}
                  </span>
                  {row.at > 0 && <span className="shrink-0 text-xs text-muted">{timeAgo(row.at)}</span>}
                </span>
                <span className={`block truncate text-sm ${row.unread ? "font-medium" : "text-muted"}`}>{preview}</span>
              </span>
              {row.unread > 0 && (
                <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1.5 text-xs font-semibold text-on-accent">
                  {row.unread}
                  <span className="sr-only"> sin leer</span>
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

type Message = { id: string; sender_id: string; body: string; created_at: string; read_at: string | null };

const PAGE = 50;

/** Denunciar lo recibido o borrar lo propio. */
function MessageAction({ id, mine, onDeleted, onError }: { id: string; mine: boolean; onDeleted: () => void; onError: (e: string | null) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const style = "text-xs text-muted underline-offset-2 hover:text-danger hover:underline";
  if (mine) {
    return (
      <button
        type="button"
        className={style}
        onClick={async () => {
          if (!confirm("¿Borrar este mensaje para las dos personas?")) return;
          onError(await mutate("delete_dm", { p_dm: id }));
          onDeleted();
        }}
      >
        Borrar
      </button>
    );
  }
  return (
    <>
      <button type="button" className={style} onClick={() => dialog.current?.showModal()}>Denunciar</button>
      <ReportDialog ref={dialog} target={{ p_dm: id }} note="Se enviarán al administrador este mensaje y hasta 5 anteriores de la conversación." />
    </>
  );
}

function Thread({ me, other }: { me: User; other: User }) {
  const [limit, setLimit] = useState(PAGE);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const messages = useQuery<Message[]>(`dm:${me.id}:${other.id}`, () =>
    supabase()
      .from("direct_messages")
      .select("id,sender_id,body,created_at,read_at")
      .or(`and(sender_id.eq.${me.id},recipient_id.eq.${other.id}),and(sender_id.eq.${other.id},recipient_id.eq.${me.id})`)
      .order("created_at", { ascending: false })
      // Uno de más para saber si quedan anteriores.
      .limit(limit + 1),
  );
  const allowed = useQuery<boolean>(`can-dm:${me.id}:${other.id}`, () => supabase().rpc("can_dm", { p_to: other.id }));
  useRealtime("direct_messages", "*", messages.reload);

  const newest = messages.data?.[0]?.id;
  const hasUnread = messages.data?.some((m) => m.sender_id === other.id && !m.read_at) ?? false;
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "nearest" });
  }, [newest]);
  useEffect(() => {
    if (hasUnread) void mutate("mark_dm_read", { p_with: other.id });
  }, [hasUnread, newest, other.id]);

  if (messages.error) return <FormError error={messages.error} />;
  if (!messages.data) return <Loading />;

  return (
    <div className="card flex h-[60vh] min-h-72 flex-col p-4">
      <ul className="flex-1 space-y-2 overflow-y-auto pb-2" aria-live="polite">
        {messages.data.length === 0 && <li className="py-8 text-center text-sm text-muted">Todavía no hay mensajes.</li>}
        {messages.data.length > limit && (
          <li className="text-center">
            <button type="button" className="btn h-8 rounded-full text-xs" onClick={() => { setLimit(limit + PAGE); messages.reload(); }}>Ver mensajes anteriores</button>
          </li>
        )}
        {messages.data.slice(0, limit).reverse().map((m) => {
          const mine = m.sender_id === me.id;
          return (
            <li key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
              <p className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm ${mine ? "bg-ink text-on-ink" : "bg-subtle"}`}>
                <span className="sr-only">{mine ? "Tú: " : `${other.name}: `}</span>
                {m.body}
              </p>
              <span className="mt-0.5 flex items-center gap-2 px-1">
                <span className="text-xs text-muted">{timeAgo(Date.parse(m.created_at))}</span>
                <MessageAction id={m.id} mine={mine} onDeleted={messages.reload} onError={setError} />
              </span>
            </li>
          );
        })}
        <div ref={bottom} />
      </ul>
      <FormError error={error ?? allowed.error} />
      {allowed.data === false ? (
        <p className="pt-3 text-center text-sm text-muted">No puedes enviar mensajes a esta persona.</p>
      ) : (
        <PendingLock>
          <form
            className="flex gap-2 pt-3"
            onSubmit={async (e) => {
              e.preventDefault();
              const body = text.trim();
              if (!body || busy) return;
              setBusy(true);
              const result = await supabase().rpc("send_dm", { p_to: other.id, p_body: body });
              setBusy(false);
              if (result.error) {
                // Aquí el límite diario cuenta conversaciones nuevas, no publicaciones.
                setError(result.error.message === "daily_limit" ? "Alcanzaste el límite de conversaciones nuevas por hoy." : errorMessage(result.error));
                return;
              }
              setError(null);
              setText("");
              messages.reload();
            }}
          >
            <input className="field rounded-full" aria-label="Mensaje" maxLength={2000} placeholder="Escribe un mensaje" value={text} onChange={(e) => setText(e.target.value)} />
            <button className="btn btn-primary rounded-full px-5" disabled={busy || !allowed.data}>Enviar</button>
          </form>
        </PendingLock>
      )}
    </div>
  );
}

export function ConversationView({ me }: { me: User }) {
  const { handle } = useParams<{ handle: string }>();
  const { user: found, missing } = useUser("username", handle);
  const other = found?.id === me.id ? undefined : found;
  if (!other && !missing && !found) return <Loading />;
  if (!other) return <Empty text="No encontramos esa conversación." href="/mensajes" action="Ver mensajes" />;
  return (
    <>
      <BackHeader title={other.name} href="/mensajes" />
      <div className="flex items-center justify-between gap-3 px-1">
        <Link href={`/u/${other.handle}`} className="flex min-w-0 items-center gap-2 text-sm text-muted hover:underline">
          <UserAvatar userId={other.id} name={other.name} className="size-8 text-xs" />
          <span className="truncate">Ver perfil</span>
        </Link>
        <ActionsMenu target={{ p_user: other.id }} authorId={other.id} />
      </div>
      <Thread key={other.id} me={me} other={other} />
    </>
  );
}

/** Botón «Mensaje» del perfil: solo aparece si la base permite escribir a esa persona. */
export function MessageButton({ userId, handle }: { userId: string; handle: string }) {
  const { meId } = useDb();
  const { data } = useQuery<boolean>(meId ? `can-dm:${meId}:${userId}` : null, () => supabase().rpc("can_dm", { p_to: userId }));
  if (!data) return null;
  return (
    <Link href={`/mensajes/${handle}`} className="btn rounded-full">
      <MessageCircle aria-hidden className="size-4" /> <span className="hidden sm:inline">Mensaje</span>
      <span className="sr-only sm:hidden">Mensaje</span>
    </Link>
  );
}

const WHO = [
  ["following", "Solo personas que sigo"],
  ["everyone", "Cualquiera"],
  ["none", "Nadie"],
] as const;

export function DmSettings({ userId }: { userId: string }) {
  const { data, reload } = useQuery<{ who: string }[]>(`dm-settings:${userId}`, () =>
    supabase().from("dm_settings").select("who").eq("user_id", userId),
  );
  const [error, setError] = useState<string | null>(null);

  return (
    <section className="card p-4">
      <label className="block text-sm font-semibold" htmlFor="dm-who">Quién puede escribirme</label>
      <p className="mt-1 text-sm text-muted">Con «Nadie» tampoco podrás enviar mensajes.</p>
      <select
        id="dm-who"
        className="field mt-3"
        disabled={!data}
        // Sin fila equivale a «personas que sigo».
        value={data?.[0]?.who ?? "following"}
        onChange={async (e) => {
          setError(await mutate("set_dm_privacy", { p_who: e.target.value }));
          reload();
        }}
      >
        {WHO.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
      <FormError error={error} />
    </section>
  );
}
