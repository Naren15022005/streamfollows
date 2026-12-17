"use client";

import { PendingLock } from "@/components/pending";
import Link from "@/components/link";
import { useState } from "react";
import { X } from "lucide-react";
import { Guard } from "@/components/guard";
import { FormError, Loading, PageTitle } from "@/components/ui";
import { GAME_PLATFORMS, mutate, PLAY_TIMES, useGames, useQuery, type GamePlatform, type PlayTime } from "@/lib/social";
import { supabase } from "@/lib/supabase";

type Profile = { region: string | null; languages: string[] | null; play_times: PlayTime[] | null; looking: boolean };
type Owned = { game_id: number; platform: GamePlatform; rank: string | null; games: { name: string } | null };

function ProfileForm({ initial }: { initial: Profile | null }) {
  const [region, setRegion] = useState(initial?.region ?? "");
  const [languages, setLanguages] = useState(initial?.languages?.join(", ") ?? "");
  const [times, setTimes] = useState<PlayTime[]>(initial?.play_times ?? []);
  const [looking, setLooking] = useState(initial?.looking ?? true);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  return (
    <form
      className="card space-y-4 p-4"
      onChange={() => setSaved(false)}
      onSubmit={async (e) => {
        e.preventDefault();
        const list = languages.split(",").map((l) => l.trim()).filter(Boolean);
        if (list.length > 5) return setError("Máximo 5 idiomas.");
        const err = await mutate("save_gamer_profile", { p_region: region.trim(), p_languages: list, p_play_times: times, p_looking: looking });
        setError(err);
        setSaved(!err);
      }}
    >
      <div>
        <label className="label" htmlFor="region">Región</label>
        <input id="region" className="field" maxLength={40} placeholder="Latinoamérica, España…" value={region} onChange={(e) => setRegion(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="languages">Idiomas (separados por comas)</label>
        <input id="languages" className="field" placeholder="Español, Inglés" value={languages} onChange={(e) => setLanguages(e.target.value)} />
      </div>
      <fieldset>
        <legend className="label">¿Cuándo juegas?</legend>
        <div className="flex flex-wrap gap-4">
          {(Object.keys(PLAY_TIMES) as PlayTime[]).map((t) => (
            <label key={t} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={times.includes(t)} onChange={(e) => setTimes(e.target.checked ? [...times, t] : times.filter((x) => x !== t))} />
              {PLAY_TIMES[t]}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={looking} onChange={(e) => setLooking(e.target.checked)} /> Estoy buscando con quién jugar
      </label>
      <FormError error={error} />
      {saved && <p role="status" className="text-sm text-ok">Guardado.</p>}
      <button className="btn btn-primary rounded-full">Guardar</button>
    </form>
  );
}

function Games({ me }: { me: string }) {
  const games = useGames();
  const mine = useQuery<Owned[]>(`mygames:${me}`, () => supabase().from("user_games").select("game_id,platform,rank,games(name)").eq("user_id", me));
  const [game, setGame] = useState("");
  const [platform, setPlatform] = useState<GamePlatform>("pc");
  const [rank, setRank] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function run(fn: string, args: Record<string, unknown>) {
    const err = await mutate(fn, args);
    setError(err);
    mine.reload();
    return err;
  }

  return (
    <section className="card p-4">
      <h2 className="text-sm font-semibold">Tus juegos</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {mine.data?.map((g) => (
          <li key={`${g.game_id}-${g.platform}`} className="flex items-center gap-2 rounded-full bg-subtle py-1 pl-3 pr-1 text-sm">
            {g.games?.name} <span className="text-muted">{GAME_PLATFORMS[g.platform]}{g.rank ? ` · ${g.rank}` : ""}</span>
            <button type="button" aria-label={`Quitar ${g.games?.name}`} className="rounded-full p-1 hover:bg-line" onClick={() => run("remove_user_game", { p_game: g.game_id, p_platform: g.platform })}>
              <X className="size-3.5" />
            </button>
          </li>
        ))}
      </ul>
      <form
        className="mt-4 flex flex-wrap gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!game) return setError("Elige un juego.");
          if (!(await run("add_user_game", { p_game: Number(game), p_platform: platform, p_rank: rank.trim() || null }))) setRank("");
        }}
      >
        <select aria-label="Juego" className="field w-auto flex-1" value={game} onChange={(e) => setGame(e.target.value)}>
          <option value="">Juego…</option>
          {games.data?.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
        <select aria-label="Plataforma" className="field w-auto" value={platform} onChange={(e) => setPlatform(e.target.value as GamePlatform)}>
          {Object.entries(GAME_PLATFORMS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <input aria-label="Rango" className="field w-32" maxLength={30} placeholder="Rango" value={rank} onChange={(e) => setRank(e.target.value)} />
        <button className="btn">Añadir</button>
      </form>
      <FormError error={error ?? mine.error} />
    </section>
  );
}

function Editor({ me }: { me: string }) {
  // Como lista: distingue "cargando" (null) de "sin perfil" ([]).
  const profile = useQuery<Profile[]>(`myprofile:${me}`, () =>
    supabase().from("gamer_profiles").select("region,languages,play_times,looking").eq("user_id", me),
  );

  return (
    <>
      <FormError error={profile.error} />
      <PendingLock>{profile.data ? <ProfileForm initial={profile.data[0] ?? null} /> : !profile.error && <Loading />}
      <Games me={me} /></PendingLock>
      <p className="mt-6 text-sm"><Link href="/jugadores" className="text-accent hover:underline">Ver jugadores compatibles →</Link></p>
    </>
  );
}

export default function GamerProfile() {
  return (
    <Guard>
      {(me) => (
        <>
          <PageTitle title="Perfil gamer" hint="Sirve para encontrarte compañeros de juego." />
          <Editor me={me.id} />
        </>
      )}
    </Guard>
  );
}
