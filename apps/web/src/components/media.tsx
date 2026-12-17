"use client";

import { ImagePlus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MediaError, prepareImage, signedUrl } from "@/lib/media";
import { needUser, useDb } from "@/lib/store";
import { Avatar } from "./ui";

export function useImageUrl(path?: string | null) {
  const [loaded, setLoaded] = useState<{ path: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!path) return;
    let live = true;
    signedUrl(path).then((url) => live && setLoaded({ path, url }));
    return () => {
      live = false;
    };
  }, [path]);
  return path && loaded?.path === path ? loaded.url : null;
}

/** Imagen de una publicación, con el hueco reservado para que nada salte al cargar. */
export function PostImage({ path, alt }: { path: string; alt: string }) {
  const url = useImageUrl(path);
  // Las horizontales llenan el marco; las verticales se ven enteras.
  const [portrait, setPortrait] = useState(false);
  return (
    <div className="mt-3 aspect-[4/3] w-full overflow-hidden rounded-lg bg-subtle">
      {/* URL firmada y temporal: next/image no aplica. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url && <img src={url} alt={alt} loading="lazy" className={`size-full ${portrait ? "object-contain" : "object-cover"}`} onLoad={(e) => setPortrait(e.currentTarget.naturalHeight > e.currentTarget.naturalWidth)} />}
    </div>
  );
}

/** Avatar de una persona: su foto si la tiene; si no, las iniciales. */
export function UserAvatar({ userId, handle, name, className = "size-10 text-sm" }: { userId?: string; handle?: string; name: string; className?: string }) {
  const db = useDb();
  const user = db.users.find((u) => (userId ? u.id === userId : u.handle === handle));
  // Quien no vino con las publicaciones se pide aparte, en una sola tanda.
  useEffect(() => {
    if (db.ready && !user && (userId || handle)) void needUser(userId ? "id" : "username", (userId ?? handle)!);
  }, [db.ready, user, userId, handle]);
  const url = useImageUrl(user?.avatar);
  if (!url) return <Avatar name={name} className={className} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="" className={`shrink-0 rounded-full object-cover ${className}`} />;
}

/** Botón para adjuntar una imagen, con vista previa. Entrega la versión ya recodificada. */
export function ImagePicker({ value, onChange, iconOnly = false }: { value: Blob | null; onChange: (image: Blob | null) => void; iconOnly?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<{ blob: Blob; url: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview.url);
  }, [preview]);

  return (
    <div className="flex items-center gap-2">
      {value && preview?.blob === value ? (
        <span className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview.url} alt="Imagen que vas a publicar" className="size-14 rounded-lg object-cover" />
          <button type="button" aria-label="Quitar imagen" className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-ink text-on-ink" onClick={() => onChange(null)}>
            <X aria-hidden className="size-3.5" />
          </button>
        </span>
      ) : (
        <button type="button" title={iconOnly ? "Foto" : undefined} className={iconOnly ? "grid size-11 shrink-0 place-items-center rounded-full text-emerald-600 hover:bg-subtle" : "inline-flex h-8 items-center gap-1.5 rounded-full px-2 text-sm font-medium text-accent hover:bg-accent-soft"} onClick={() => input.current?.click()}>
          <ImagePlus aria-hidden className={iconOnly ? "size-6" : "size-4"} /> <span className={iconOnly ? "sr-only" : "sr-only sm:not-sr-only"}>Foto</span>
        </button>
      )}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        aria-label="Elegir imagen"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          try {
            const blob = await prepareImage(file, 1600);
            setPreview({ blob, url: URL.createObjectURL(blob) });
            setError(null);
            onChange(blob);
          } catch (err) {
            setError(err instanceof MediaError ? err.message : "No pudimos usar esa imagen.");
          }
        }}
      />
      {error && <span role="alert" className="text-xs text-danger">{error}</span>}
    </div>
  );
}
