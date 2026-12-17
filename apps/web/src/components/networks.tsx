"use client";

import { useState } from "react";
import { errorMessage } from "@/lib/errors";
import { useQuery } from "@/lib/social";
import { supabase } from "@/lib/supabase";
import { PLATFORMS, type Platform } from "@/lib/types";
import { FormError } from "./ui";

type Account = { id: string; platform: Platform; handle: string; url: string };

const useAccounts = (userId: string) =>
  useQuery<Account[]>(`accounts:${userId}`, () =>
    supabase().from("linked_accounts").select("id,platform,handle,url").eq("user_id", userId).order("created_at"),
  );

/** Redes visibles en el perfil. */
export function NetworkLinks({ userId }: { userId: string }) {
  const { data } = useAccounts(userId);
  if (!data?.length) return null;
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {data.map((a) => (
        <li key={a.id}>
          <a href={a.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 hover:underline">
            <span aria-hidden className="size-2 rounded-full" style={{ background: PLATFORMS[a.platform].color }} />
            {PLATFORMS[a.platform].label}
          </a>
        </li>
      ))}
    </ul>
  );
}

function handleOf(url: string) {
  try {
    const u = new URL(url);
    return (u.pathname.split("/").filter(Boolean).pop() ?? u.hostname).slice(0, 80);
  } catch {
    return url.slice(0, 80);
  }
}

export function NetworkSettings({ userId }: { userId: string }) {
  const { data, reload } = useAccounts(userId);
  const [platform, setPlatform] = useState<Platform>("youtube");
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <section className="card p-4">
      <h2 className="text-sm font-semibold">Mis redes</h2>
      <p className="mt-1 text-sm text-muted">Aparecen en tu perfil.</p>
      <ul className="mt-3 space-y-2">
        {data?.map((a) => (
          <li key={a.id} className="flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0 truncate"><b>{PLATFORMS[a.platform].label}</b> <span className="text-muted">{a.handle}</span></span>
            <button
              type="button"
              className="btn h-8"
              onClick={async () => {
                const { error } = await supabase().from("linked_accounts").delete().eq("id", a.id);
                setError(error ? errorMessage(error) : null);
                reload();
              }}
            >
              Quitar
            </button>
          </li>
        ))}
      </ul>
      <form
        className="mt-3 flex flex-col gap-2 sm:flex-row"
        onSubmit={async (e) => {
          e.preventDefault();
          const clean = url.trim();
          const { error } = await supabase().from("linked_accounts").insert({ platform, handle: handleOf(clean), url: clean });
          setError(error ? (error.code === "23505" ? "Ya tienes esa red. Quítala para cambiarla." : errorMessage(error)) : null);
          if (!error) setUrl("");
          reload();
        }}
      >
        <select aria-label="Red" className="field sm:w-36" value={platform} onChange={(e) => setPlatform(e.target.value as Platform)}>
          {Object.entries(PLATFORMS).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}
        </select>
        <input aria-label="Enlace de tu perfil" type="url" required maxLength={500} className="field flex-1" placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} />
        <button className="btn">Añadir</button>
      </form>
      <FormError error={error} />
    </section>
  );
}
