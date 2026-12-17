"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useHasSession } from "@/components/site-account";
import { FormError } from "@/components/ui";
import { mutate } from "@/lib/social";

const KINDS = [
  ["access", "No puedo entrar"],
  ["security", "Un problema de seguridad"],
  ["other", "Otra cosa"],
] as const;
type Kind = (typeof KINDS)[number][0];

export function SupportForm() {
  const asked = useSearchParams().get("tipo");
  const signedIn = useHasSession();
  const [kind, setKind] = useState<Kind>(KINDS.find(([k]) => k === asked)?.[0] ?? "other");
  const [login, setLogin] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const needsLogin = kind === "access" && !signedIn;

  if (sent) {
    return <p role="status" className="mt-8 rounded-2xl bg-ok-soft p-5 text-sm text-ok">Mensaje enviado. La administración lo verá en su panel.</p>;
  }

  return (
    <form
      className="mt-8 space-y-4"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        if (needsLogin && !login.trim()) return setError("Escribe tu usuario o tu correo para poder ayudarte.");
        if (message.trim().length < 10) return setError("El mensaje necesita al menos 10 caracteres.");
        setBusy(true);
        const err = await mutate("send_support", { p_kind: kind, p_message: message.trim(), p_login: login.trim() || null });
        setBusy(false);
        setError(err);
        setSent(!err);
      }}
    >
      <div>
        <label className="label" htmlFor="kind">¿Qué pasa?</label>
        <select id="kind" className="field" value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
          {KINDS.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </select>
      </div>
      <div>
        <label className="label" htmlFor="login">Tu usuario o correo{needsLogin ? "" : " (opcional)"}</label>
        <input id="login" className="field" required={needsLogin} maxLength={120} autoComplete="username" value={login} onChange={(e) => setLogin(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="message">Mensaje</label>
        <textarea id="message" rows={5} required minLength={10} maxLength={1000} className="field" value={message} onChange={(e) => setMessage(e.target.value)} />
        <p className="mt-1 text-xs text-muted">No escribas tu contraseña. {message.length}/1000</p>
      </div>
      <FormError error={error} />
      <button className="btn btn-primary w-full rounded-full" disabled={busy}>{busy ? "Enviando…" : "Enviar"}</button>
    </form>
  );
}
