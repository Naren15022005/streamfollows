import { supabase } from "./supabase";

const sent = new Set<string>();

/** Anota un fallo del navegador (solo con sesión; la base limita a 20 por hora). Nunca lanza. */
export async function reportError(error: unknown) {
  try {
    const message = (error instanceof Error ? error.message : String(error)).slice(0, 300);
    if (!message || sent.has(message) || sent.size >= 10) return;
    sent.add(message);
    const { data } = await supabase().auth.getSession();
    if (!data.session) return;
    await supabase().rpc("log_client_error", {
      p_message: message,
      // Sin consulta ni fragmento: pueden llevar datos personales o tokens.
      p_path: location.pathname,
      p_detail: (error instanceof Error ? (error.stack ?? "") : "").replace(/[?#][^\s):]*/g, "").slice(0, 2000),
    });
  } catch {
    // Informar de un error no puede provocar otro.
  }
}
