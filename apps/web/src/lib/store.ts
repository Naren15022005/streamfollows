"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { errorMessage } from "./errors";
import { MediaError, removeAllImages, removeImage, uploadImage } from "./media";
import type { Tag } from "./types";
import { isPwned, PWNED_TEXT } from "./pwned";
import { PRIVACY_VERSION } from "./privacy";
import { supabase } from "./supabase";
import type { Comment, Db, Showcase, User } from "./types";

// Capa de datos: lecturas con RLS y escrituras por RPC (ver docs/API.md).
export const DAILY_LIMIT = 2;

type Snapshot = Db & { ready: boolean; loadError: boolean };
const empty: Snapshot = { users: [], communities: [], showcases: [], meId: null, opens: {}, openCounts: {}, pending: false, mustChangePassword: false, ready: false, loadError: false };
let snapshot = empty;
let started = false;
let sequence = 0;
const listeners = new Set<() => void>();

function emit(next: Snapshot) {
  snapshot = next;
  listeners.forEach((l) => l());
}

/** Filas tal como las devuelve la base de datos. */
type ProfileRow = { id: string; username: string; tags: Tag[] | null; avatar_path: string | null };
type CommunityRow = { id: string; slug: string; name: string; description: string; rules: string; created_by: string | null; is_demo: boolean; tags: Tag[]; member_count: number };
type PostRow = {
  id: string; community_id: string; author_id: string; platform: Db["showcases"][number]["platform"]; title: string; url: string; created_at: string;
  support_count: number; comment_count: number; kind: Db["showcases"][number]["kind"]; body: string | null; like_count: number; image_path: string | null;
  author: ProfileRow | null; post_likes?: { user_id: string }[]; post_supports?: { user_id: string }[];
};
type CommentRow = { id: string; post_id: string; author_id: string; body: string; created_at: string; author: ProfileRow | null };

const PROFILE = "id,username,tags,avatar_path";
const POST = `id,community_id,author_id,platform,title,url,created_at,support_count,comment_count,kind,body,like_count,image_path,author:profiles!posts_author_id_fkey(${PROFILE})`;
/** Me gusta y apoyos propios (la base solo devuelve los tuyos); sin sesión no hay permiso para pedirlos. */
const postColumns = (signedIn: boolean) => (signedIn ? `${POST},post_likes(user_id),post_supports(user_id)` : POST);
const PAGE_SIZE = 50;

// Lo que se pide bajo demanda se recuerda para volver a traerlo en cada recarga.
const extraPosts = new Set<string>();
const people = new Map<string, User>();
const threads = new Map<string, Comment[]>();

const toUser = (p: ProfileRow): User => ({ id: p.id, handle: p.username, name: `@${p.username}`, tags: p.tags ?? [], avatar: p.avatar_path });
const remember = (rows: (ProfileRow | null | undefined)[]) => rows.forEach((p) => p && people.set(p.id, toUser(p)));

function toShowcase(p: PostRow, me: string | null): Showcase {
  return {
    id: p.id,
    communityId: p.community_id,
    authorId: p.author_id,
    platform: p.platform,
    title: p.title,
    url: p.url,
    at: Date.parse(p.created_at),
    kind: p.kind,
    body: p.body ?? "",
    image: p.image_path,
    likeCount: p.like_count,
    likedByMe: !!p.post_likes?.some((l) => l.user_id === me),
    supportCount: p.support_count,
    supportedByMe: !!p.post_supports?.some((s) => s.user_id === me),
    commentCount: p.comment_count,
    comments: threads.get(p.id) ?? [],
  };
}

/** Añade o actualiza publicaciones sueltas sin recargar el resto. */
function merge(rows: PostRow[]) {
  remember(rows.map((r) => r.author));
  const byId = new Map(snapshot.showcases.map((s) => [s.id, s]));
  for (const row of rows) {
    extraPosts.add(row.id);
    byId.set(row.id, toShowcase(row, snapshot.meId));
  }
  emit({ ...snapshot, users: [...people.values()], showcases: [...byId.values()].sort((a, b) => b.at - a.at) });
}

/** Trae las publicaciones que falten (enlaces directos, muro antiguo). */
export async function ensurePosts(ids: string[]) {
  const have = new Set(snapshot.showcases.map((s) => s.id));
  const missing = ids.filter((id) => !have.has(id)).slice(0, 100);
  if (!missing.length) return;
  const { data, error } = await supabase().from("posts").select(postColumns(!!snapshot.meId)).in("id", missing);
  if (!error) merge(data as unknown as PostRow[]);
}

/** Una página de las publicaciones de una comunidad o de una persona. `done`: no quedan más. */
export async function loadPosts(column: "community_id" | "author_id", value: string, before?: number) {
  let query = supabase().from("posts").select(postColumns(!!snapshot.meId)).eq(column, value).order("created_at", { ascending: false }).limit(PAGE_SIZE);
  if (before) query = query.lt("created_at", new Date(before).toISOString());
  const { data, error } = await query;
  if (error) return { done: false, error: errorMessage(error) };
  merge(data as unknown as PostRow[]);
  return { done: data.length < PAGE_SIZE, error: null };
}

async function fetchThreads(ids: string[]) {
  if (!ids.length) return;
  const { data, error } = await supabase()
    .from("comments")
    .select(`id,post_id,author_id,body,created_at,author:profiles!comments_author_id_fkey(${PROFILE})`)
    .in("post_id", ids)
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) return;
  const rows = data as unknown as CommentRow[];
  remember(rows.map((r) => r.author));
  for (const id of ids) {
    // Se piden los más recientes y se muestran en orden; el último abierto va al final.
    threads.delete(id);
    threads.set(id, rows.filter((c) => c.post_id === id).reverse().map((c) => ({ id: c.id, authorId: c.author_id, text: c.body, at: Date.parse(c.created_at) })));
  }
}

/** Los comentarios se piden solo al abrir la publicación. */
export async function loadComments(postId: string) {
  await fetchThreads([postId]);
  emit({ ...snapshot, users: [...people.values()], showcases: snapshot.showcases.map((s) => (s.id === postId ? { ...s, comments: threads.get(postId) ?? [] } : s)) });
}

// Las personas que faltan se piden juntas, en una sola consulta por tanda.
const wanted = { id: new Set<string>(), username: new Set<string>() };
const asked = new Set<string>();
const waiting: (() => void)[] = [];
let batch: ReturnType<typeof setTimeout> | undefined;

/** Perfil bajo demanda; se resuelve cuando ya está (o se sabe que no existe). */
export function needUser(by: "id" | "username", value: string) {
  if (snapshot.users.some((u) => (by === "id" ? u.id : u.handle) === value) || asked.has(`${by}:${value}`)) return Promise.resolve();
  wanted[by].add(value);
  return new Promise<void>((resolve) => {
    waiting.push(resolve);
    batch ??= setTimeout(async () => {
      batch = undefined;
      const done = waiting.splice(0);
      for (const column of ["id", "username"] as const) {
        const values = [...wanted[column]].slice(0, 100);
        wanted[column].clear();
        if (!values.length) continue;
        const { data, error } = await supabase().from("profiles").select(PROFILE).in(column, values);
        if (error) continue;
        values.forEach((v) => asked.add(`${column}:${v}`));
        remember(data as ProfileRow[]);
      }
      emit({ ...snapshot, users: [...people.values()] });
      done.forEach((f) => f());
    }, 0);
  });
}

// Al entrar solo se traen lo reciente y lo propio; lo demás, al abrir cada pantalla.
const TIMEOUT = 12_000;

export function reload() {
  emit({ ...snapshot, loadError: false, ready: snapshot.users.length > 0 });
  return load();
}

async function fetchOpens() {
  const { data } = await supabase().from("link_opens").select("post_id,opened_at").order("opened_at", { ascending: false }).limit(1000);
  const opens: Record<string, number> = {};
  // El tope evita esperas de más si el reloj del equipo va atrasado.
  for (const o of (data ?? []) as { post_id: string; opened_at: string }[]) opens[o.post_id] = Math.min(Date.parse(o.opened_at), Date.now());
  return opens;
}

/** Recoge los enlaces abiertos en otra pestaña o dispositivo. */
async function syncOpens() {
  const me = snapshot.meId;
  if (!me || document.visibilityState !== "visible") return;
  const opens = await fetchOpens();
  if (snapshot.meId === me) emit({ ...snapshot, opens: { ...opens, ...snapshot.opens } });
}

async function load() {
  const turn = ++sequence;
  try {
    const sb = supabase();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const deadline = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("timeout")), TIMEOUT);
    });
    deadline.catch(() => {});
    const { data: auth } = await Promise.race([sb.auth.getSession(), deadline]);
    const me = auth.session?.user.id ?? null;
    if (me !== snapshot.meId) asked.clear();
    const columns = postColumns(!!me);
    const known = [...extraPosts].slice(-200);
    const queries = Promise.all([
      sb.from("communities").select("id,slug,name,description,rules,created_by,is_demo,tags,member_count").order("created_at").limit(500),
      sb.from("posts").select(columns).order("created_at", { ascending: false }).limit(100),
      known.length ? sb.from("posts").select(columns).in("id", known) : Promise.resolve({ data: [], error: null }),
      me ? sb.from("profiles").select(PROFILE).eq("id", me) : Promise.resolve({ data: [], error: null }),
    ]);
    const mine = me
      ? Promise.all([
          sb.from("memberships").select("community_id").eq("user_id", me).limit(1000),
          fetchOpens(),
          sb.rpc("my_post_opens"),
          sb.rpc("my_account_status"),
        ])
      : null;
    const results = await Promise.race([queries, deadline]);
    if (results.some((r) => r.error)) throw new Error("load");
    const [communities, recent, older, own] = results.map((r) => r.data) as unknown as [CommunityRow[], PostRow[], PostRow[], ProfileRow[]];
    const extra = mine ? await Promise.race([mine, deadline]) : null;
    await Promise.race([fetchThreads([...threads.keys()].slice(-3)), deadline]);
    clearTimeout(timer);
    const joined = new Set(((extra?.[0].data ?? []) as { community_id: string }[]).map((m) => m.community_id));
    const opens = extra?.[1] ?? {};
    // Lo pulsado en esta pestaña usa el reloj local y manda sobre el del servidor.
    if (me === snapshot.meId) Object.assign(opens, snapshot.opens);
    const openCounts: Record<string, number> = {};
    for (const o of (extra?.[2].data ?? []) as { post_id: string; opens: number }[]) openCounts[o.post_id] = Number(o.opens);
    const status = extra?.[3] ?? null;
    const posts = [...new Map([...older, ...recent].map((r) => [r.id, r])).values()];
    remember([...own, ...posts.map((r) => r.author)]);
    if (turn !== sequence) return;
    emit({
      ready: true,
      loadError: false,
      meId: me,
      opens,
      openCounts,
      pending: status?.data === "pending",
      mustChangePassword: status?.data === "change_password",
      users: [...people.values()],
      communities: communities.map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        description: c.description,
        rules: c.rules.split("\n").filter(Boolean),
        ownerId: c.created_by ?? "",
        demo: c.is_demo,
        tags: c.tags ?? [],
        // Solo la propia: la lista de miembros se pide al abrirla.
        memberIds: me && joined.has(c.id) ? [me] : [],
        memberCount: c.member_count,
      })),
      showcases: posts.map((r) => toShowcase(r, me)).sort((a, b) => b.at - a.at),
    });
  } catch {
    if (turn === sequence) emit({ ...snapshot, ready: true, loadError: true });
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!started) {
    started = true;
    try {
      // Fuera del callback de auth para no bloquear el cliente.
      document.addEventListener("visibilitychange", () => void syncOpens());
      supabase().auth.onAuthStateChange((event) => {
        if (event === "SIGNED_IN" || event === "SIGNED_OUT") setTimeout(load, 0);
      });
    } catch {
      // Sin configuración: load() marca el error.
    }
    load();
  }
  return () => {
    listeners.delete(listener);
  };
}

export function useDb() {
  return useSyncExternalStore(subscribe, () => snapshot, () => empty);
}

/** Una persona por usuario o id, pidiéndola si aún no está. `missing`: no existe. */
export function useUser(by: "id" | "username", value: string) {
  const db = useDb();
  const user = db.users.find((u) => (by === "id" ? u.id : u.handle) === value);
  const [checked, setChecked] = useState<string | null>(null);
  useEffect(() => {
    if (!db.ready || user) return;
    let live = true;
    void needUser(by, value).then(() => live && setChecked(value));
    return () => {
      live = false;
    };
  }, [db.ready, user, by, value]);
  return { user, missing: db.ready && !user && checked === value };
}

const NETWORK = "Sin conexión con el servidor. Inténtalo de nuevo.";

/**
 * Publica y, si hay imagen, la adjunta. `error` significa que no se publicó;
 * `warning`, que se publicó sin la imagen.
 */
async function publishWithImage(
  image: Blob | null,
  publish: () => PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>,
): Promise<{ error: string | null; warning?: string }> {
  let path: string | null = null;
  try {
    if (image) path = await uploadImage(snapshot.meId!, image);
    const { data, error } = await publish();
    if (error) {
      if (path) await removeImage(path);
      return { error: errorMessage(error) };
    }
    let warning: string | undefined;
    if (path) {
      const attached = await supabase().rpc("set_post_image", { p_post: (data as { id: string }).id, p_path: path });
      if (attached.error) {
        await removeImage(path);
        warning = "Se publicó, pero no pudimos añadir la imagen.";
      }
    }
    await load();
    return { error: null, warning };
  } catch (err) {
    return { error: err instanceof MediaError ? err.message : NETWORK };
  }
}

/** Ejecuta una escritura, recarga y devuelve el mensaje de error o null. */
async function run(call: () => PromiseLike<{ error: { message: string; code?: string } | null }>) {
  try {
    const { error } = await call();
    if (error) return errorMessage(error);
    await load();
    return null;
  } catch {
    return NETWORK;
  }
}

export const actions = {
  signIn: (email: string, password: string) =>
    run(() => supabase().auth.signInWithPassword({ email, password })),

  /** `confirm` indica que falta confirmar el correo antes de entrar. */
  async signUp(input: { username: string; email: string; password: string }) {
    let confirm = false;
    if (await isPwned(input.password)) return { error: PWNED_TEXT, confirm };
    // La base reemplaza en silencio un usuario repetido: se avisa antes.
    const taken = await supabase().from("profiles").select("id").ilike("username", input.username.replace(/_/g, "\\_")).limit(1);
    if (taken.data?.length) return { error: errorMessage({ message: "username_taken" }), confirm };
    const error = await run(async () => {
      const result = await supabase().auth.signUp({
        email: input.email,
        password: input.password,
        options: {
          data: { username: input.username, display_name: input.username, privacy_version: PRIVACY_VERSION },
        },
      });
      confirm = !result.error && !result.data.session;
      return result;
    });
    return { error, confirm };
  },

  signOut: () => run(() => supabase().auth.signOut()),

  /** Borra la cuenta tras comprobar la contraseña. Irreversible. */
  async deleteAccount(password: string, username: string) {
    try {
      const sb = supabase();
      const { data } = await sb.auth.getUser();
      const email = data.user?.email;
      if (!email) return errorMessage({ message: "auth_required" });
      const check = await sb.auth.signInWithPassword({ email, password });
      if (check.error) return "La contraseña no es correcta.";
      await removeAllImages(data.user!.id);
      const { error } = await sb.rpc("delete_my_account", { p_confirm: username });
      if (error) return errorMessage(error);
      await sb.auth.signOut({ scope: "local" });
      await load();
      return null;
    } catch {
      return NETWORK;
    }
  },

  async changePassword(current: string, password: string) {
    if (await isPwned(password)) return PWNED_TEXT;
    try {
      // Se comprueba la actual antes de cambiarla: una sesión abierta no basta.
      const { data } = await supabase().auth.getSession();
      const email = data.session?.user.email;
      if (!email) return errorMessage({ message: "auth_required" });
      const check = await supabase().auth.signInWithPassword({ email, password: current });
      if (check.error) return "La contraseña actual no es correcta.";
    } catch {
      return NETWORK;
    }
    return run(() => supabase().auth.updateUser({ password, current_password: current }));
  },


  setMyTags: (tags: Tag[]) => run(() => supabase().from("profiles").update({ tags }).eq("id", snapshot.meId!)),

  setCommunityTags: (communityId: string, tags: Tag[]) =>
    run(() => supabase().rpc("set_community_tags", { p_community: communityId, p_tags: tags })),

  async createCommunity(name: string, description: string, tags: Tag[]) {
    let slug = "";
    const error = await run(async () => {
      const result = await supabase()
        .rpc("create_community", { p_name: name.trim(), p_description: description.trim() });
      const created = result.data as { id?: string; slug?: string } | null;
      slug = created?.slug ?? "";
      // La comunidad ya existe: si fallan las etiquetas se cambian después en Reglas.
      if (created?.id && tags.length) await supabase().rpc("set_community_tags", { p_community: created.id, p_tags: tags });
      return result;
    });
    return { error, slug };
  },

  toggleMembership: (communityId: string) =>
    run(() => supabase().rpc("toggle_membership", { p_community: communityId })),

  publish: (communityId: string, title: string, url: string, image: Blob | null = null) =>
    publishWithImage(image, () => supabase().rpc("publish_showcase", { p_community: communityId, p_title: title.trim(), p_url: url.trim() })),

  toggleSupport: (postId: string) => run(() => supabase().rpc("toggle_support", { p_post: postId })),

  /** Registra que abriste el enlace; no recarga para no mover la pantalla. */
  async openPost(postId: string) {
    if (!snapshot.meId || snapshot.opens[postId] !== undefined) return;
    emit({ ...snapshot, opens: { ...snapshot.opens, [postId]: Date.now() } });
    const { error } = await supabase().rpc("open_post", { p_post: postId });
    // Si no quedó registrado, se puede volver a intentar.
    if (error) {
      const opens = { ...snapshot.opens };
      delete opens[postId];
      emit({ ...snapshot, opens });
    }
  },

  publishThought: (body: string, image: Blob | null = null) =>
    publishWithImage(image, () => supabase().rpc("publish_thought", { p_body: body })),

  /** Cambia la foto de perfil, o la quita con null, y borra la anterior. */
  async setAvatar(image: Blob | null) {
    const me = snapshot.users.find((u) => u.id === snapshot.meId);
    if (!me) return errorMessage({ message: "auth_required" });
    try {
      const path = image ? await uploadImage(me.id, image) : null;
      const { error } = await supabase().rpc("set_avatar", { p_path: path });
      if (error) {
        if (path) await removeImage(path);
        return errorMessage(error);
      }
      if (me.avatar) await removeImage(me.avatar);
      await load();
      return null;
    } catch (err) {
      return err instanceof MediaError ? err.message : NETWORK;
    }
  },

  removePost: (postId: string) => run(() => supabase().rpc("remove_post", { p_post: postId })),

  /** Cambia al instante y se deshace si la base lo rechaza. */
  async toggleLike(postId: string) {
    const flip = () =>
      emit({
        ...snapshot,
        showcases: snapshot.showcases.map((s) => (s.id === postId ? { ...s, likedByMe: !s.likedByMe, likeCount: s.likeCount + (s.likedByMe ? -1 : 1) } : s)),
      });
    flip();
    const { error } = await supabase().rpc("toggle_like", { p_post: postId });
    if (!error) return null;
    flip();
    return errorMessage(error);
  },

  toggleBlock: (userId: string) => run(() => supabase().rpc("toggle_block", { p_user: userId })),

  toggleHide: (postId: string) => run(() => supabase().rpc("toggle_hide", { p_post: postId })),

  comment: (postId: string, text: string) =>
    run(() => supabase().rpc("add_comment", { p_post: postId, p_body: text.trim() })),
};
