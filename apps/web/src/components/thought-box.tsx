"use client";

import { useState } from "react";
import { actions, useDb } from "@/lib/store";
import { ImagePicker, UserAvatar } from "./media";
import { PendingLock } from "./pending";
import { FormError } from "./ui";

/** Publicación libre: solo texto. */
export function ThoughtBox({ extra }: { extra?: React.ReactNode }) {
  const db = useDb();
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [image, setImage] = useState<Blob | null>(null);
  const me = db.users.find((u) => u.id === db.meId);
  if (!me) return null;
  // Solo se pinta en el cliente (hace falta la sesión). En pantallas estrechas el nombre no cabe.
  const placeholder = window.matchMedia("(min-width: 640px)").matches ? `¿Qué estás pensando, ${me.name}?` : "¿Qué estás pensando?";

  return (
    <PendingLock>
      <form
        className="card space-y-3 p-3 sm:p-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const body = text.trim();
          if (body.length < 3) return setError("Escribe al menos 3 caracteres.");
          setBusy(true);
          const result = await actions.publishThought(body, image);
          setBusy(false);
          setError(result.error ?? result.warning ?? null);
          if (result.error) return;
          setText("");
          setImage(null);
        }}
      >
        <div className="flex items-start gap-2 sm:gap-3">
          <UserAvatar userId={me.id} name={me.name} className="mt-0.5 size-10 text-sm" />
          <textarea
            aria-label="¿Qué estás pensando?"
            placeholder={placeholder}
            rows={text ? 3 : 1}
            maxLength={2000}
            className={`min-w-0 flex-1 resize-none bg-subtle px-4 py-2.5 text-base leading-6 placeholder:text-muted focus:outline-none ${text ? "rounded-2xl" : "overflow-hidden whitespace-nowrap rounded-full"}`}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <ImagePicker value={image} onChange={setImage} iconOnly />
          {extra}
        </div>
        <FormError error={error} />
        {(text || image) && (
          <div className="flex justify-end">
            <button className="btn btn-primary rounded-full px-5" disabled={busy || !text.trim()}>Publicar</button>
          </div>
        )}
      </form>
    </PendingLock>
  );
}
