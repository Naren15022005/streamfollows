"use client";

import { useEffect, useState } from "react";
import { loadPosts, useDb } from "@/lib/store";
import { FormError } from "./ui";

/** Pide las publicaciones de una comunidad o persona y ofrece las anteriores. */
export function usePagedPosts(column: "community_id" | "author_id", value: string) {
  const db = useDb();
  const [state, setState] = useState<{ done: boolean; error: string | null; loaded: string }>({ done: true, error: null, loaded: "" });
  const items = db.showcases.filter((s) => (column === "community_id" ? s.communityId : s.authorId) === value).sort((a, b) => b.at - a.at);

  useEffect(() => {
    if (!db.ready || !value) return;
    void loadPosts(column, value).then((r) => setState({ done: r.done, error: r.error, loaded: value }));
  }, [db.ready, db.meId, column, value]);

  const more = (
    <>
      <FormError error={state.error} />
      {!state.done && items.length > 0 && (
        <div className="py-3 text-center">
          <button
            type="button"
            className="btn rounded-full"
            onClick={async () => {
              const oldest = items[items.length - 1].at;
              const r = await loadPosts(column, value, oldest);
              setState({ done: r.done, error: r.error, loaded: value });
            }}
          >
            Ver anteriores
          </button>
        </div>
      )}
    </>
  );
  // Sin nada aún y sin respuesta: todavía no se puede decir que esté vacío.
  return { items, more, loading: !items.length && state.loaded !== value };
}
