"use client";

import { useState } from "react";
import { actions } from "@/lib/store";
import type { User } from "@/lib/types";
import { NetworkSettings } from "./networks";
import { PendingLock } from "./pending";
import { TagPicker } from "./tags";
import { FormError } from "./ui";

/** Pestaña «Editar perfil». Cada cambio se guarda al hacerlo; «Listo» cierra la pestaña. */
export function ProfileEditor({ me, onDone }: { me: User; onDone: () => void }) {
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      <PendingLock>
        <section className="card p-4">
          <h2 className="text-sm font-semibold">Temas y preferencias</h2>
          <TagPicker legend="¿Cómo te describes? Se ve en tu perfil y nos ayuda a mostrarte contenido que te interese." value={me.tags} onChange={async (tags) => setError(await actions.setMyTags(tags))} />
          <FormError error={error} />
        </section>
        <NetworkSettings userId={me.id} />
      </PendingLock>
      <div className="flex items-center justify-between gap-3">
        <p className="px-1 text-xs text-muted">Los cambios se guardan al momento.</p>
        <button type="button" className="btn btn-primary shrink-0 rounded-full px-6" onClick={onDone}>Listo</button>
      </div>
    </>
  );
}
