"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink, Play } from "lucide-react";
import { linkKind, platformOf, type Preview } from "@/lib/preview";
import { actions } from "@/lib/store";
import { PLATFORMS, type Showcase } from "@/lib/types";

const cache = new Map<string, Promise<Preview | null>>();

function getPreview(url: string) {
  let request = cache.get(url);
  if (!request) {
    request = fetch(`/api/preview?url=${encodeURIComponent(url)}`)
      .then((r) => (r.ok ? (r.json() as Promise<Preview>) : null))
      .catch(() => null);
    cache.set(url, request);
  }
  return request;
}

/** Vista previa del enlace: imagen y título de la plataforma, o una portada con su color. */
export function LinkPreview({ item, demo }: { item: Showcase; demo: boolean }) {
  const platform = PLATFORMS[item.platform];
  const box = useRef<HTMLSpanElement>(null);
  const [data, setData] = useState<Preview | null>(null);
  const [broken, setBroken] = useState(false);
  const valid = !demo && !!platformOf(item.url);

  // Se pide al acercarse a la pantalla, no por cada publicación de la lista.
  useEffect(() => {
    const el = box.current;
    if (!valid || !el) return;
    let live = true;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void getPreview(item.url).then((p) => live && setData(p));
    }, { rootMargin: "400px" });
    observer.observe(el);
    return () => {
      live = false;
      observer.disconnect();
    };
  }, [valid, item.url]);

  let host = item.url;
  try {
    host = new URL(item.url).hostname.replace(/^www\./, "");
  } catch {}
  const kind = linkKind(item.url, item.platform);
  const image = !broken ? data?.image : null;
  const playable = ["Video", "Short", "Clip", "Canción", "Directo", "Reel"].includes(kind);

  const content = (
    <>
      <span ref={box} className={`relative grid w-full place-items-center overflow-hidden text-white ${image ? "aspect-[1.91/1]" : "aspect-[2.6/1]"}`} style={{ background: `linear-gradient(135deg, ${platform.color}, color-mix(in srgb, ${platform.color} 45%, #0f1419))` }}>
        {image ? (
          <>
            {/* Fondo difuminado para las carátulas cuadradas o verticales. Imágenes de la plataforma: next/image no aplica. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt="" aria-hidden referrerPolicy="no-referrer" className="absolute inset-0 size-full scale-125 object-cover opacity-60 blur-2xl" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt="" referrerPolicy="no-referrer" loading="lazy" onError={() => setBroken(true)} className={`absolute inset-0 size-full ${item.platform === "youtube" && kind !== "Canal" ? "object-cover" : "object-contain"}`} />
          </>
        ) : (
          <span className="text-center">
            <span className="block text-2xl font-semibold tracking-tight">{platform.label}</span>
            <span className="block text-sm opacity-85">{kind}</span>
          </span>
        )}
        {image && playable && (
          <span aria-hidden className="absolute grid size-14 place-items-center rounded-full bg-black/60 transition group-hover:scale-110">
            <Play className="ml-0.5 size-6 fill-current" />
          </span>
        )}
      </span>
      <span className="flex items-center gap-3 px-3 py-2.5">
        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted">
            <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: platform.color }} />
            <span className="truncate">{platform.label} · {kind} · {host}</span>
          </span>
          {data?.title && <span className="mt-0.5 line-clamp-2 block text-sm font-medium">{data.title}</span>}
          {data?.author && <span className="block truncate text-xs text-muted">{data.author}</span>}
        </span>
        <span className="shrink-0 whitespace-nowrap text-xs tabular-nums text-muted">{item.supportCount} {item.supportCount === 1 ? "apoyo" : "apoyos"}</span>
        {!demo && <ExternalLink aria-hidden className="size-4 shrink-0 text-muted" />}
      </span>
    </>
  );

  const style = "group mt-3 block w-full overflow-hidden rounded-xl bg-subtle text-left transition-colors hover:bg-canvas";
  // Los enlaces de ejemplo son falsos: no navegan.
  return demo ? (
    <button type="button" className={style} onClick={() => actions.openPost(item.id)}>{content}</button>
  ) : (
    <a href={item.url} target="_blank" rel="noopener noreferrer" className={style} onClick={() => actions.openPost(item.id)} onAuxClick={() => actions.openPost(item.id)}>
      {content}
    </a>
  );
}
