import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/** Ninguna petición espera sin fin: al vencer el plazo falla y la pantalla muestra el error. */
function timedFetch(input: RequestInfo | URL, init?: RequestInit) {
  const url = input instanceof Request ? input.url : String(input);
  // Las imágenes necesitan más margen en redes lentas.
  const control = new AbortController();
  const timer = setTimeout(() => control.abort(new DOMException("timeout", "TimeoutError")), url.includes("/storage/") ? 60_000 : 15_000);
  init?.signal?.addEventListener("abort", () => control.abort(init.signal!.reason));
  return fetch(input, { ...init, signal: control.signal }).finally(() => clearTimeout(timer));
}

// Cliente perezoso: el build no necesita las variables de entorno.
export function supabase() {
  client ??= createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { global: { fetch: timedFetch } },
  );
  return client;
}
