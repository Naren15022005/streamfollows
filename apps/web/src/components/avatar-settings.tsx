"use client";

import { useRef, useState } from "react";
import { Camera, X } from "lucide-react";
import { MediaError, prepareImage } from "@/lib/media";
import { actions } from "@/lib/store";
import type { User } from "@/lib/types";
import { UserAvatar } from "./media";
import { FormError } from "./ui";

function useAvatarUpload() {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(file: File | null) {
    setBusy(true);
    try {
      setError(await actions.setAvatar(file ? await prepareImage(file, 512) : null));
    } catch (err) {
      setError(err instanceof MediaError ? err.message : "No pudimos usar esa imagen.");
    }
    setBusy(false);
  }

  return { input, error, busy, save };
}

/** Foto de perfil editable en el propio perfil: se pulsa la foto para cambiarla. */
export function AvatarEditor({ me, className, editing }: { me: User; className: string; editing: boolean }) {
  const { input, error, busy, save } = useAvatarUpload();
  // Fuera de la edición es solo la foto.
  if (!editing) return <UserAvatar userId={me.id} name={me.name} className={`relative -mt-4 sm:-mt-8 ${className}`} />;
  return (
    <div className="relative -mt-4 shrink-0 sm:-mt-8">
      <button type="button" disabled={busy} onClick={() => input.current?.click()} aria-label={me.avatar ? "Cambiar foto de perfil" : "Subir foto de perfil"} title="Cambiar foto" className="group relative block rounded-full">
        <UserAvatar userId={me.id} name={me.name} className={className} />
        <span className="absolute bottom-0 right-0 grid size-8 place-items-center rounded-full bg-ink text-bg ring-2 ring-bg">
          <Camera aria-hidden className="size-4" strokeWidth={1.75} />
        </span>
      </button>
      {me.avatar && (
        <button type="button" disabled={busy} onClick={() => save(null)} aria-label="Quitar foto" title="Quitar foto" className="absolute left-0 top-0 grid size-6 place-items-center rounded-full bg-bg text-muted shadow ring-1 ring-ink/10 hover:text-ink">
          <X aria-hidden className="size-3.5" />
        </button>
      )}
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" aria-label="Elegir foto de perfil" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void save(f); }} />
      {error && <p role="alert" className="absolute left-0 top-full z-10 mt-1 w-56 rounded bg-bg p-1 text-xs text-danger shadow">{error}</p>}
    </div>
  );
}

/** Cambiar o quitar la foto de perfil (Ajustes). */
export function AvatarSettings({ me }: { me: User }) {
  const { input, error, busy, save } = useAvatarUpload();
  return (
    <div className="space-y-2 py-3">
      <div className="flex items-center gap-4">
        <UserAvatar userId={me.id} name={me.name} className="size-16 text-xl" />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn rounded-full" disabled={busy} onClick={() => input.current?.click()}>
            {busy ? "Guardando…" : me.avatar ? "Cambiar foto" : "Subir foto"}
          </button>
          {me.avatar && <button type="button" className="btn rounded-full" disabled={busy} onClick={() => save(null)}>Quitar</button>}
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        aria-label="Elegir foto de perfil"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) void save(file);
        }}
      />
      <FormError error={error} />
    </div>
  );
}
