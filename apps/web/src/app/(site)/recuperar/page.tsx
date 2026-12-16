"use client";

import Link from "next/link";
import { useState } from "react";
import { FormError } from "@/components/ui";
import { actions } from "@/lib/store";
import { validateResetEmail } from "@/lib/validation";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <div className="mx-auto max-w-sm py-24 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Revisa tu correo</h1>
        <p className="mt-3 text-sm text-muted">Si existe una cuenta con {email.trim()}, te enviamos un enlace para cambiar la contraseña.</p>
        <Link href="/entrar" className="btn mt-6">Volver a iniciar sesión</Link>
      </div>
    );
  }

  return (
    <form
      className="mx-auto max-w-sm space-y-4 py-20"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        const invalid = validateResetEmail(email);
        if (invalid) return setError(invalid);
        setBusy(true);
        const err = await actions.requestPasswordReset(email.trim());
        setBusy(false);
        setError(err);
        if (!err) setSent(true);
      }}
    >
      <h1 className="mb-2 text-2xl font-semibold tracking-tight">Recupera tu contraseña</h1>
      <p className="text-sm text-muted">Escribe el correo de tu cuenta y te enviaremos un enlace.</p>
      <div>
        <label className="label" htmlFor="email">Correo</label>
        <input id="email" type="email" required autoComplete="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <FormError error={error} />
      <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Enviando…" : "Enviar enlace"}</button>
      <p className="text-center text-sm text-muted">
        <Link href="/entrar" className="text-accent hover:underline">Volver a iniciar sesión</Link>
      </p>
    </form>
  );
}
