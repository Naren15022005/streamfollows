"use client";

import Link from "@/components/link";
import { UserAvatar } from "@/components/media";
import { useState } from "react";
import { FollowButton } from "@/components/follow-button";
import { Guard } from "@/components/guard";
import { Empty, FormError, Loading, PageTitle } from "@/components/ui";
import { useGames, useQuery } from "@/lib/social";
import { supabase } from "@/lib/supabase";

type Match = { user_id: string; username: string; score: number; shared_games: string[] | null; region: string | null };

function Matches() {
  const games = useGames();
  const [game, setGame] = useState("");
  const { data, error } = useQuery<Match[]>(`match:${game}`, () => supabase().rpc("match_players", { p_game: game ? Number(game) : null, p_limit: 30 }));

  return (
    <>
      <select aria-label="Filtrar por juego" className="field" value={game} onChange={(e) => setGame(e.target.value)}>
        <option value="">Todos los juegos</option>
        {games.data?.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
      </select>
      <FormError error={error} />
      {!data && !error && <Loading />}
      {data?.length === 0 && <Empty text="Aún no hay coincidencias. Completa tu perfil gamer." href="/perfil/gamer" action="Completar perfil" />}
      <ul className="space-y-2">
        {data?.map((m) => (
          <li key={m.user_id} className="card flex items-center gap-3 p-4">
            <UserAvatar userId={m.user_id} name={m.username} />
            <div className="min-w-0 flex-1">
              <Link href={`/u/${m.username}`} className="block truncate text-sm font-semibold hover:underline">@{m.username}</Link>
              <p className="truncate text-xs text-muted">{m.region}</p>
              {!!m.shared_games?.length && <p className="mt-1 text-xs text-accent">En común: {m.shared_games.join(", ")}</p>}
            </div>
            <FollowButton userId={m.user_id} />
          </li>
        ))}
      </ul>
    </>
  );
}

export default function Players() {
  return (
    <Guard>
      {() => (
        <>
          <PageTitle title="Jugadores" hint="Personas compatibles con tus juegos y horarios." />
          <Matches />
        </>
      )}
    </Guard>
  );
}
