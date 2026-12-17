import { PLATFORMS, type Platform } from "./types";

export type Preview = { title: string | null; image: string | null; author: string | null };

/** Plataforma de un enlace admitido (https y dominio propio de la plataforma), o nulo. */
export function platformOf(link: string): Platform | null {
  try {
    const u = new URL(link);
    if (u.protocol !== "https:" || u.port || u.username || u.password) return null;
    const found = Object.entries(PLATFORMS).find(([, p]) => p.hosts.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`)));
    return (found?.[0] as Platform) ?? null;
  } catch {
    return null;
  }
}

/** Dominios de imágenes de cada plataforma; los mismos que admite la política de seguridad. */
export const IMAGE_HOSTS = ["ytimg.com", "ggpht.com", "googleusercontent.com", "scdn.co", "spotifycdn.com", "tiktokcdn.com", "tiktokcdn-us.com", "tiktokcdn-eu.com", "jtvnw.net", "kick.com", "cdninstagram.com", "fbcdn.net"];

export function safeImage(src: unknown) {
  if (typeof src !== "string") return null;
  try {
    const u = new URL(src);
    return u.protocol === "https:" && IMAGE_HOSTS.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`)) ? u.href : null;
  } catch {
    return null;
  }
}

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

const decode = (s: string) =>
  s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (all, code: string) => {
    if (code[0] !== "#") return NAMED[code.toLowerCase()] ?? all;
    const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : Number(code.slice(1));
    return n <= 0x10ffff ? String.fromCodePoint(n) : all;
  });

/** Valor de una etiqueta `<meta property|name="…" content="…">`. */
export function meta(html: string, key: string) {
  const tag = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*>`, "i"))?.[0];
  const value = tag?.match(/content=(?:"([^"]*)"|'([^']*)')/i);
  const text = value?.[1] ?? value?.[2];
  return text ? decode(text).slice(0, 300) : null;
}

/** La pantalla de acceso de la plataforma no describe el enlace. */
export const pageTitle = (title: string | null) => (title && /^(iniciar sesi[oó]n|inicia sesi[oó]n|log ?in)\b/i.test(title) ? null : title);

/** Qué es el enlace, a partir de su dirección. */
export function linkKind(link: string, platform: Platform) {
  let path = "/";
  try {
    path = new URL(link).pathname;
  } catch {}
  const has = (re: RegExp) => re.test(path);
  switch (platform) {
    case "youtube":
      return has(/^\/shorts\//) ? "Short" : has(/^\/(@|channel\/|c\/|user\/)/) ? "Canal" : has(/^\/playlist/) ? "Lista" : has(/^\/live\//) ? "Directo" : "Video";
    case "twitch":
    case "kick":
      return has(/clip/) ? "Clip" : has(/\/videos?\//) ? "Video" : "Canal";
    case "tiktok":
      return has(/\/video\//) ? "Video" : has(/\/live/) ? "Directo" : "Perfil";
    case "instagram":
      return has(/^\/reels?\//) ? "Reel" : has(/^\/(p|tv)\//) ? "Publicación" : "Perfil";
    case "facebook":
      return has(/videos|watch|reel/) ? "Video" : has(/posts|photo/) ? "Publicación" : "Página";
    case "spotify":
      return has(/\/track\//) ? "Canción" : has(/\/album\//) ? "Álbum" : has(/\/playlist\//) ? "Lista" : has(/\/artist\//) ? "Artista" : has(/\/(episode|show)\//) ? "Pódcast" : "Música";
  }
}
