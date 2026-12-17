"use client";

import { useSignedIn } from "@/lib/session";
import { GAME_PLATFORMS, PLAY_TIMES, useQuery, type GamePlatform, type PlayTime } from "@/lib/social";
import { supabase } from "@/lib/supabase";

type Profile = { region: string | null; languages: string[] | null; play_times: PlayTime[] | null; looking: boolean };
type Owned = { platform: GamePlatform; rank: string | null; games: { name: string } | null };

/** Resumen gamer que se muestra en un perfil. */
export function GamerCard({ userId }: { userId: string }) {
  // La base solo enseña el perfil gamer a quien ha entrado.
  const signedIn = useSignedIn();
  const profile = useQuery<Profile | null>(signedIn ? `gp:${userId}` : null, () =>
    supabase().from("gamer_profiles").select("region,languages,play_times,looking").eq("user_id", userId).maybeSingle(),
  );
  const games = useQuery<Owned[]>(signedIn ? `ug:${userId}` : null, () => supabase().from("user_games").select("platform,rank,games(name)").eq("user_id", userId));
  const p = profile.data;
  if (!p && !games.data?.length) return null;
  const facts = [p?.region, p?.languages?.join(", "), p?.play_times?.map((t) => PLAY_TIMES[t]).join(", ")].filter(Boolean);

  return (
    <section aria-label="Perfil gamer" className="mt-4">
      {p?.looking && <p className="mb-2 inline-block rounded-full bg-ok-soft px-3 py-1 text-xs font-semibold text-ok">Buscando con quién jugar</p>}
      {facts.length > 0 && <p className="text-sm text-muted">{facts.join(" · ")}</p>}
      <ul className="mt-2 flex flex-wrap gap-2">
        {games.data?.map((g, i) => (
          <li key={i} className="rounded-full bg-subtle px-3 py-1 text-xs">
            <span className="font-medium">{g.games?.name}</span> <span className="text-muted">{GAME_PLATFORMS[g.platform]}{g.rank ? ` · ${g.rank}` : ""}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
