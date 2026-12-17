"use client";

import { UserAvatar } from "@/components/media";
import { PendingLock } from "@/components/pending";
import Link from "@/components/link";
import { useState } from "react";
import { Guard } from "@/components/guard";
import { Empty, FormError, Loading, PageTitle, timeAgo } from "@/components/ui";
import { GAME_PLATFORMS, mutate, useGames, useQuery, type Game, type GamePlatform } from "@/lib/social";
import { useDb } from "@/lib/store";
import { supabase } from "@/lib/supabase";

type Person = { username: string } | null;
type Request = { user_id: string; message: string | null; status: "pending" | "accepted" | "rejected"; user: Person };
type Group = {
  id: string; author_id: string; game_id: number; platform: GamePlatform; title: string; details: string | null;
  slots: number; accepted_count: number; expires_at: string; closed_at: string | null; created_at: string;
  author: Person; lfg_requests: Request[];
};

const STATUS = { pending: "Solicitud enviada", accepted: "Te aceptaron", rejected: "No fue aceptada" };

function GroupCard({ group, me, game, reload }: { group: Group; me: string; game?: Game; reload: () => void }) {
  const [message, setMessage] = useState("");
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mine = group.author_id === me;
  const own = group.lfg_requests.find((r) => r.user_id === me);
  const name = group.author ? `@${group.author.username}` : "Alguien";
  const full = group.accepted_count >= group.slots;

  async function run(fn: string, args: Record<string, unknown>) {
    const err = await mutate(fn, args);
    setError(err);
    if (!err) setAsking(false);
    reload();
  }

  return (
    <li className="card flex gap-3 p-4">
      <UserAvatar userId={group.author_id} name={name} />
      <div className="min-w-0 flex-1">
        <p className="text-sm">
          <Link href={`/u/${group.author?.username}`} className="font-semibold hover:underline">{name}</Link>{" "}
          <span className="text-muted">· {timeAgo(Date.parse(group.created_at))}</span>
        </p>
        <p className="text-xs font-medium text-accent">{game?.name} · {GAME_PLATFORMS[group.platform]}</p>
        <h2 className="mt-1 text-[15px] font-medium">{group.title}</h2>
        {group.details && <p className="mt-1 text-sm text-muted">{group.details}</p>}
        <p className="mt-2 text-xs text-muted">{full ? "Grupo completo" : `${group.slots - group.accepted_count} de ${group.slots} lugares libres`}</p>

        {mine ? (
          <div className="mt-3 space-y-2">
            {group.lfg_requests.map((r) => (
              <div key={r.user_id} className="flex flex-wrap items-center gap-2 text-sm">
                <Link href={`/u/${r.user?.username}`} className="font-medium hover:underline">@{r.user?.username}</Link>
                {r.message && <span className="text-muted">{r.message}</span>}
                {r.status === "pending" ? (
                  <span className="ml-auto flex gap-2">
                    <button type="button" className="btn btn-primary h-8 rounded-full text-xs" disabled={full} onClick={() => run("respond_lfg", { p_lfg: group.id, p_user: r.user_id, p_accept: true })}>Aceptar</button>
                    <button type="button" className="btn h-8 rounded-full text-xs" onClick={() => run("respond_lfg", { p_lfg: group.id, p_user: r.user_id, p_accept: false })}>Rechazar</button>
                  </span>
                ) : (
                  <span className="ml-auto text-xs text-muted">{r.status === "accepted" ? "Aceptado" : "Rechazado"}</span>
                )}
              </div>
            ))}
            <button type="button" className="btn h-8 rounded-full text-xs" onClick={() => run("close_lfg", { p_lfg: group.id })}>Cerrar grupo</button>
          </div>
        ) : own ? (
          <p className="mt-3 text-sm font-medium">{STATUS[own.status]}</p>
        ) : asking ? (
          <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); run("request_lfg", { p_lfg: group.id, p_message: message.trim() }); }}>
            <input className="field" aria-label="Mensaje" maxLength={280} placeholder="Preséntate (opcional)" value={message} onChange={(e) => setMessage(e.target.value)} />
            <button className="btn btn-primary">Enviar</button>
          </form>
        ) : (
          !full && <button type="button" className="btn btn-primary mt-3 h-8 rounded-full text-xs" onClick={() => setAsking(true)}>Quiero unirme</button>
        )}
        <FormError error={error} />
      </div>
    </li>
  );
}

function NewGroup({ games, onDone }: { games: Game[]; onDone: () => void }) {
  const [game, setGame] = useState("");
  const [platform, setPlatform] = useState<GamePlatform>("pc");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [slots, setSlots] = useState(3);
  const [hours, setHours] = useState(24);
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="card space-y-3 p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!game) return setError("Elige un juego.");
        if (title.trim().length < 3) return setError("El título necesita al menos 3 caracteres.");
        const err = await mutate("create_lfg", { p_game: Number(game), p_platform: platform, p_title: title.trim(), p_details: details.trim(), p_slots: slots, p_hours: hours });
        setError(err);
        if (!err) onDone();
      }}
    >
      <div className="flex gap-2">
        <select aria-label="Juego" className="field" value={game} onChange={(e) => setGame(e.target.value)}>
          <option value="">Juego…</option>
          {games.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        <select aria-label="Plataforma" className="field w-auto" value={platform} onChange={(e) => setPlatform(e.target.value as GamePlatform)}>
          {Object.entries(GAME_PLATFORMS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <input aria-label="Título" className="field" maxLength={100} placeholder="¿Para qué buscas grupo?" value={title} onChange={(e) => setTitle(e.target.value)} />
      <textarea aria-label="Detalles" rows={2} className="field" maxLength={1000} placeholder="Detalles (opcional)" value={details} onChange={(e) => setDetails(e.target.value)} />
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className="label">Lugares</span>
          <input type="number" min={1} max={20} required className="field w-24" value={slots} onChange={(e) => setSlots(Number(e.target.value))} />
        </label>
        <label className="text-sm">
          <span className="label">Disponible durante</span>
          <select className="field w-40" value={hours} onChange={(e) => setHours(Number(e.target.value))}>
            {[[3, "3 horas"], [24, "1 día"], [72, "3 días"], [168, "1 semana"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <button className="btn btn-primary ml-auto rounded-full px-5">Publicar grupo</button>
      </div>
      <FormError error={error} />
    </form>
  );
}

function Groups({ me }: { me: string }) {
  const db = useDb();
  const games = useGames();
  const [filter, setFilter] = useState("");
  const [creating, setCreating] = useState(false);
  const { data, error, reload } = useQuery<Group[]>(`lfg:${filter}`, () => {
    let query = supabase()
      .from("lfg_posts")
      .select("*,author:profiles!lfg_posts_author_id_fkey(username),lfg_requests(user_id,message,status,user:profiles!lfg_requests_user_id_fkey(username))")
      .is("closed_at", null)
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(50);
    if (filter) query = query.eq("game_id", Number(filter));
    return query;
  });

  return (
    <>
      <div className="flex gap-2">
        <select aria-label="Filtrar por juego" className="field" value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">Todos los juegos</option>
          {games.data?.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        <PendingLock><button type="button" className="btn btn-primary" title={db.pending ? "Disponible cuando el administrador apruebe tu cuenta" : undefined} aria-expanded={creating} onClick={() => setCreating(!creating)}>Crear grupo</button></PendingLock>
      </div>
      {creating && <NewGroup games={games.data ?? []} onDone={() => { setCreating(false); reload(); }} />}
      <FormError error={error} />
      {!data && !error && <Loading />}
      {data?.length === 0 && <Empty text="No hay grupos abiertos. Crea el primero." />}
      <PendingLock><ul className="space-y-2">
        {data?.map((g) => <GroupCard key={g.id} group={g} me={me} game={games.data?.find((x) => x.id === g.game_id)} reload={reload} />)}
      </ul></PendingLock>
    </>
  );
}

export default function GroupsPage() {
  return (
    <Guard>
      {(me) => (
        <>
          <PageTitle title="Gaming" hint="Grupos para jugar con gente disponible.">
            <Link href="/jugadores" className="grid min-h-11 place-items-center text-sm font-medium text-accent hover:underline">Jugadores</Link>
          </PageTitle>
          <Groups me={me.id} />
        </>
      )}
    </Guard>
  );
}
