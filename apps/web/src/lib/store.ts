"use client";

import { useSyncExternalStore } from "react";
import { errorMessage } from "./errors";
import { supabase } from "./supabase";
import type { Db } from "./types";

// Capa de datos: lecturas con RLS y escrituras por RPC (ver docs/API.md).
export const DAILY_LIMIT = 2;

// Versión del aviso de privacidad que acepta quien se registra (la base la exige: consent_required).
// Confirmada por backend; pendiente de confirmación de producto antes de publicar.
export const PRIVACY_VERSION = "2026-12-14";

type Snapshot = Db & { ready: boolean; loadError: boolean };
const empty: Snapshot = { users: [], communities: [], showcases: [], meId: null, ready: false, loadError: false };
let snapshot = empty;
let started = false;
let sequence = 0;
const listeners = new Set<() => void>();

function emit(next: Snapshot) {
  snapshot = next;
  listeners.forEach((l) => l());
}

/** Filas tal como las devuelve la base de datos. */
type Rows = {
  profiles: { id: string; username: string; display_name: string };
  communities: { id: string; slug: string; name: string; description: string; rules: string; created_by: string | null; is_demo: boolean };
  memberships: { community_id: string; user_id: string };
  posts: { id: string; community_id: string; author_id: string; platform: Db["showcases"][number]["platform"]; title: string; url: string; created_at: string };
  post_supports: { post_id: string; user_id: string };
  comments: { id: string; post_id: string; author_id: string; body: string; created_at: string };
};

// El demo carga todo de una vez; con más datos habrá que paginar por pantalla.
const TIMEOUT = 12_000;

export function reload() {
  emit({ ...snapshot, loadError: false, ready: snapshot.users.length > 0 });
  return load();
}

async function load() {
  const turn = ++sequence;
  try {
    const sb = supabase();
    const { data: auth } = await sb.auth.getSession();
    const queries = Promise.all([
      sb.from("profiles").select("id,username,display_name").limit(1000),
      sb.from("communities").select("id,slug,name,description,rules,created_by,is_demo").order("created_at").limit(500),
      sb.from("memberships").select("community_id,user_id").limit(1000),
      sb.from("posts").select("id,community_id,author_id,platform,title,url,created_at").eq("kind", "showcase").order("created_at", { ascending: false }).limit(300),
      sb.from("post_supports").select("post_id,user_id").limit(1000),
      sb.from("comments").select("id,post_id,author_id,body,created_at").order("created_at").limit(1000),
    ]);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const results = await Promise.race([
      queries,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("timeout")), TIMEOUT);
      }),
    ]).finally(() => clearTimeout(timer));
    if (results.some((r) => r.error)) throw new Error("load");
    const [profiles, communities, memberships, posts, supports, comments] = results.map((r) => r.data) as [
      Rows["profiles"][], Rows["communities"][], Rows["memberships"][], Rows["posts"][], Rows["post_supports"][], Rows["comments"][],
    ];
    if (turn !== sequence) return;
    emit({
      ready: true,
      loadError: false,
      meId: auth.session?.user.id ?? null,
      users: profiles.map((p) => ({ id: p.id, handle: p.username, name: p.display_name || p.username })),
      communities: communities.map((c) => ({
        id: c.id,
        slug: c.slug,
        name: c.name,
        description: c.description,
        rules: c.rules.split("\n").filter(Boolean),
        ownerId: c.created_by ?? "",
        demo: c.is_demo,
        memberIds: memberships.filter((m) => m.community_id === c.id).map((m) => m.user_id),
      })),
      showcases: posts.map((p) => ({
        id: p.id,
        communityId: p.community_id,
        authorId: p.author_id,
        platform: p.platform,
        title: p.title,
        url: p.url,
        at: Date.parse(p.created_at),
        supporterIds: supports.filter((s) => s.post_id === p.id).map((s) => s.user_id),
        comments: comments
          .filter((c) => c.post_id === p.id)
          .map((c) => ({ id: c.id, authorId: c.author_id, text: c.body, at: Date.parse(c.created_at) })),
      })),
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

const NETWORK = "Sin conexión con el servidor. Inténtalo de nuevo.";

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
  async signUp(input: { name: string; username: string; email: string; password: string }) {
    let confirm = false;
    // La base reemplaza en silencio un usuario repetido: se avisa antes.
    const taken = await supabase().from("profiles").select("id").ilike("username", input.username.replace(/_/g, "\\_")).limit(1);
    if (taken.data?.length) return { error: errorMessage({ message: "username_taken" }), confirm };
    const error = await run(async () => {
      const result = await supabase().auth.signUp({
        email: input.email,
        password: input.password,
        options: {
          data: { username: input.username, display_name: input.name, privacy_version: PRIVACY_VERSION },
          emailRedirectTo: `${location.origin}/inicio`,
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
      const { error } = await sb.rpc("delete_my_account", { p_confirm: username });
      if (error) return errorMessage(error);
      await sb.auth.signOut({ scope: "local" });
      await load();
      return null;
    } catch {
      return NETWORK;
    }
  },

  changePassword: (password: string) => run(() => supabase().auth.updateUser({ password })),

  /** Envía el enlace de recuperación. Responde igual exista o no el correo. */
  async requestPasswordReset(email: string) {
    try {
      const { error } = await supabase().auth.resetPasswordForEmail(email, {
        redirectTo: `${location.origin}/recuperar/nueva`,
      });
      return error ? errorMessage(error) : null;
    } catch {
      return NETWORK;
    }
  },

  rename: (name: string) =>
    run(() => supabase().from("profiles").update({ display_name: name.trim() }).eq("id", snapshot.meId!)),

  async createCommunity(name: string, description: string) {
    let slug = "";
    const error = await run(async () => {
      const result = await supabase()
        .rpc("create_community", { p_name: name.trim(), p_description: description.trim() });
      slug = (result.data as { slug?: string } | null)?.slug ?? "";
      return result;
    });
    return { error, slug };
  },

  toggleMembership: (communityId: string) =>
    run(() => supabase().rpc("toggle_membership", { p_community: communityId })),

  publish: (communityId: string, title: string, url: string) =>
    run(() => supabase().rpc("publish_showcase", { p_community: communityId, p_title: title.trim(), p_url: url.trim() })),

  toggleSupport: (postId: string) => run(() => supabase().rpc("toggle_support", { p_post: postId })),

  report: (postId: string, reason: string) =>
    run(() => supabase().rpc("report_content", { p_reason: reason.trim(), p_post: postId })),

  comment: (postId: string, text: string) =>
    run(() => supabase().rpc("add_comment", { p_post: postId, p_body: text.trim() })),
};
