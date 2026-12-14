"use client";

import { useSyncExternalStore } from "react";
import { seed } from "./seed";
import { PLATFORMS, type Db, type Platform } from "./types";

// Capa de datos del demo: vive en el navegador. Es el único módulo a
// sustituir por Supabase (Auth + lecturas con RLS + funciones RPC).
const KEY = "streamfollows-demo-v1";
export const DAILY_LIMIT = 2;
const DAY = 86_400_000;

type Snapshot = Db & { ready: boolean };
const serverSnapshot: Snapshot = { ...seed, ready: false };
let cache: Snapshot | null = null;
const listeners = new Set<() => void>();

function read(): Snapshot {
  if (cache) return cache;
  let db = seed;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) db = JSON.parse(raw) as Db;
  } catch {
    // Almacenamiento bloqueado o dañado: se usa la semilla.
  }
  cache = { ...db, ready: true };
  return cache;
}

function write(db: Db) {
  cache = { ...db, ready: true };
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    // Sin persistencia: el demo sigue funcionando en memoria.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useDb() {
  return useSyncExternalStore(subscribe, read, () => serverSnapshot);
}

const uid = () => Math.random().toString(36).slice(2, 10);

const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// Solo https y dominios de la plataforma elegida.
function validUrl(value: string, platform: Platform) {
  try {
    const u = new URL(value);
    return (
      u.protocol === "https:" &&
      PLATFORMS[platform].hosts.some((h) => u.hostname === h || u.hostname.endsWith(`.${h}`))
    );
  } catch {
    return false;
  }
}

/** Las acciones con validación devuelven un mensaje de error, o null si salió bien. */
export const actions = {
  signIn(name: string): string | null {
    const db = read();
    const clean = name.trim();
    const handle = slugify(clean).replace(/-/g, ".");
    if (clean.length < 3 || !handle) return "Escribe un nombre de al menos 3 caracteres.";
    const found = db.users.find((u) => u.handle === handle);
    const user = found ?? { id: uid(), handle, name: clean };
    write({ ...db, users: found ? db.users : [...db.users, user], meId: user.id });
    return null;
  },

  rename(name: string): string | null {
    const db = read();
    const clean = name.trim();
    if (clean.length < 3) return "Escribe un nombre de al menos 3 caracteres.";
    write({ ...db, users: db.users.map((u) => (u.id === db.meId ? { ...u, name: clean } : u)) });
    return null;
  },

  reset() {
    write(seed);
  },

  signOut() {
    write({ ...read(), meId: null });
  },

  createCommunity(name: string, description: string): string | null {
    const db = read();
    if (!db.meId) return "Entra para crear una comunidad.";
    const slug = slugify(name);
    if (name.trim().length < 3 || !slug) return "El nombre necesita al menos 3 caracteres.";
    if (db.communities.some((c) => c.slug === slug)) return "Ya existe una comunidad con ese nombre.";
    write({
      ...db,
      communities: [
        ...db.communities,
        {
          id: uid(),
          slug,
          name: name.trim(),
          description: description.trim(),
          rules: ["Gente real, sin bots", "Comenta antes de publicar"],
          ownerId: db.meId,
          memberIds: [db.meId],
        },
      ],
    });
    return null;
  },

  toggleMembership(communityId: string) {
    const db = read();
    const me = db.meId;
    if (!me) return;
    write({
      ...db,
      communities: db.communities.map((c) =>
        c.id !== communityId || c.ownerId === me
          ? c
          : {
              ...c,
              memberIds: c.memberIds.includes(me)
                ? c.memberIds.filter((id) => id !== me)
                : [...c.memberIds, me],
            },
      ),
    });
  },

  publish(communityId: string, title: string, url: string, platform: Platform): string | null {
    const db = read();
    const me = db.meId;
    const community = db.communities.find((c) => c.id === communityId);
    if (!me || !community?.memberIds.includes(me)) return "Únete a la comunidad para publicar.";
    const here = db.showcases.filter((s) => s.communityId === communityId);
    const othersWork = here.some((s) => s.authorId !== me);
    if (othersWork && !here.some((s) => s.comments.some((c) => c.authorId === me)))
      return "Antes de publicar, comenta el trabajo de otra persona en esta comunidad.";
    if (here.filter((s) => s.authorId === me && Date.now() - s.at < DAY).length >= DAILY_LIMIT)
      return `Límite de ${DAILY_LIMIT} publicaciones al día alcanzado.`;
    if (title.trim().length < 5) return "El título necesita al menos 5 caracteres.";
    if (!validUrl(url, platform)) return `Pega un enlace https de ${PLATFORMS[platform].label}.`;
    const item = {
      id: uid(),
      communityId,
      authorId: me,
      platform,
      title: title.trim(),
      url,
      at: Date.now(),
      supporterIds: [],
      comments: [],
    };
    write({ ...db, showcases: [item, ...db.showcases] });
    return null;
  },

  toggleSupport(showcaseId: string) {
    const db = read();
    const me = db.meId;
    if (!me) return;
    write({
      ...db,
      showcases: db.showcases.map((s) =>
        s.id !== showcaseId || s.authorId === me
          ? s
          : {
              ...s,
              supporterIds: s.supporterIds.includes(me)
                ? s.supporterIds.filter((id) => id !== me)
                : [...s.supporterIds, me],
            },
      ),
    });
  },

  comment(showcaseId: string, text: string): string | null {
    const db = read();
    const me = db.meId;
    const target = db.showcases.find((s) => s.id === showcaseId);
    const community = db.communities.find((c) => c.id === target?.communityId);
    if (!me || !community?.memberIds.includes(me)) return "Únete a la comunidad para comentar.";
    if (target?.authorId === me) return "No puedes comentar tu propia publicación.";
    if (text.trim().length < 10) return "Deja un comentario útil (mínimo 10 caracteres).";
    const entry = { id: uid(), authorId: me, text: text.trim(), at: Date.now() };
    write({
      ...db,
      showcases: db.showcases.map((s) =>
        s.id === showcaseId ? { ...s, comments: [...s.comments, entry] } : s,
      ),
    });
    return null;
  },
};
