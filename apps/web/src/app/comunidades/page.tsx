"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus, Users } from "lucide-react";
import { actions, useDb } from "@/lib/store";

export default function Communities() {
  const db = useDb();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-extrabold">Comunidades</h1>
        {db.meId && (
          <button type="button" className="btn" aria-expanded={creating} onClick={() => setCreating(!creating)}>
            <Plus className="size-4" /> Crear
          </button>
        )}
      </div>

      {creating && (
        <form
          className="card mt-4 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const err = actions.createCommunity(name, description);
            setError(err);
            if (!err) {
              setCreating(false);
              setName("");
              setDescription("");
            }
          }}
        >
          <input className="field" placeholder="Nombre" aria-label="Nombre" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
          <textarea className="field" placeholder="¿Para quién es?" aria-label="Descripción" maxLength={200} value={description} onChange={(e) => setDescription(e.target.value)} />
          {error && <p role="alert" className="text-sm text-brand">{error}</p>}
          <button className="btn btn-primary">Crear comunidad</button>
        </form>
      )}

      <ul className="mt-6 grid gap-4 sm:grid-cols-2">
        {db.communities.map((c) => (
          <li key={c.id}>
            <Link href={`/c/${c.slug}`} className="card block h-full hover:border-brand">
              <h2 className="font-display text-xl font-bold">{c.name}</h2>
              <p className="mt-2 text-sm text-muted">{c.description}</p>
              <p className="mt-4 flex items-center gap-1.5 text-sm text-muted">
                <Users className="size-4" /> {c.memberIds.length} {c.memberIds.length === 1 ? "persona" : "personas"}
                {db.meId && c.memberIds.includes(db.meId) && (
                  <span className="ml-auto rounded-full bg-support-soft px-2.5 py-0.5 text-xs font-semibold text-support">Eres parte</span>
                )}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
