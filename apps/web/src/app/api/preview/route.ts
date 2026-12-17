import type { NextRequest } from "next/server";
import { meta, pageTitle, platformOf, safeImage, type Preview } from "@/lib/preview";

// Solo se consultan las plataformas admitidas: nunca una dirección arbitraria (evita SSRF).
const OEMBED: Record<string, string> = {
  youtube: "https://www.youtube.com/oembed?format=json&url=",
  spotify: "https://open.spotify.com/oembed?url=",
  tiktok: "https://www.tiktok.com/oembed?url=",
};
const HEADERS = { "user-agent": "Mozilla/5.0 (compatible; LinkPreview/1.0)", "accept-language": "es" };
const MAX_BYTES = 3_000_000;
const EMPTY: Preview = { title: null, image: null, author: null };

async function fromOembed(endpoint: string, signal: AbortSignal): Promise<Preview | null> {
  const res = await fetch(endpoint, { headers: HEADERS, signal, redirect: "error" });
  if (!res.ok) return null;
  const data = (await res.json()) as { title?: string; author_name?: string; thumbnail_url?: string };
  return { title: data.title?.slice(0, 300) || null, author: data.author_name?.slice(0, 100) || null, image: safeImage(data.thumbnail_url) };
}

/** Etiquetas Open Graph de la página. Cada redirección vuelve a validarse. */
async function fromPage(link: string, signal: AbortSignal): Promise<Preview> {
  let url = link;
  for (let hop = 0; hop < 4; hop++) {
    const res = await fetch(url, { headers: HEADERS, signal, redirect: "manual" });
    const next = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && next) {
      url = new URL(next, url).href;
      if (!platformOf(url)) break;
      continue;
    }
    if (!res.ok || !res.body) break;
    // Se lee solo hasta encontrar lo necesario.
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let html = "";
    let size = 0;
    while (size < MAX_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      html += decoder.decode(value, { stream: true });
      if (meta(html, "og:title") && meta(html, "og:image")) break;
    }
    void reader.cancel();
    return { title: pageTitle(meta(html, "og:title")), image: safeImage(meta(html, "og:image")), author: null };
  }
  return EMPTY;
}

export async function GET(request: NextRequest) {
  const link = request.nextUrl.searchParams.get("url") ?? "";
  const platform = link.length <= 500 ? platformOf(link) : null;
  if (!platform) return Response.json(EMPTY, { status: 400 });

  let preview = EMPTY;
  try {
    const signal = AbortSignal.timeout(7000);
    const oembed = OEMBED[platform] && (await fromOembed(OEMBED[platform] + encodeURIComponent(link), signal));
    preview = oembed || (await fromPage(link, signal));
  } catch {
    // Sin datos se muestra la tarjeta de la plataforma.
  }
  // Las imágenes de algunas plataformas caducan: un día de caché como mucho.
  const found = preview.title || preview.image;
  return Response.json(preview, { headers: { "cache-control": `public, max-age=3600, s-maxage=${found ? 86400 : 600}` } });
}
