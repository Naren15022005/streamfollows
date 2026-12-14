"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";
import { Avatar, DemoBadge, Empty, Loading, PageTitle } from "@/components/ui";
import { useDb } from "@/lib/store";

export default function Communities() {
  const db = useDb();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const list = db.communities.filter((c) => `${c.name} ${c.description}`.toLowerCase().includes(q));

  return (
    <>
      <PageTitle title="Comunidades" hint="Encuentra tu grupo o crea uno.">
        <Link href="/comunidades/nueva" className="btn btn-primary"><Plus className="size-4" /> Nueva</Link>
      </PageTitle>
      <input type="search" className="field mb-4" placeholder="Buscar" aria-label="Buscar comunidades" value={query} onChange={(e) => setQuery(e.target.value)} />
      {!db.ready ? (
        <Loading />
      ) : list.length ? (
        <ul className="-mx-4 divide-y divide-line">
          {list.map((c) => (
            <li key={c.id}>
              <Link href={`/c/${c.slug}`} className="flex items-center gap-3 p-4 hover:bg-subtle">
                <Avatar name={c.name} className="size-10 text-sm" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-sm font-medium"><span className="truncate">{c.name}</span>{c.demo && <DemoBadge />}</span>
                  <span className="block truncate text-sm text-muted">{c.description}</span>
                </span>
                <span className="text-right text-xs text-muted">
                  {c.memberIds.length} {c.memberIds.length === 1 ? "persona" : "personas"}
                  {db.meId && c.memberIds.includes(db.meId) && <span className="block text-ok">Eres parte</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Empty text={q ? "Sin resultados." : "Todavía no hay comunidades. Crea la primera."} />
      )}
    </>
  );
}
