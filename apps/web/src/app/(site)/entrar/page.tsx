"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormError } from "@/components/ui";
import { actions } from "@/lib/store";
import { validateSignIn } from "@/lib/validation";

export default function SignIn() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="mx-auto max-w-sm space-y-4 py-20"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        const invalid = validateSignIn(email, password);
        if (invalid) return setError(invalid);
        setBusy(true);
        const err = await actions.signIn(email.trim(), password);
        setBusy(false);
        setError(err);
        if (!err) router.push("/inicio");
      }}
    >
      <h1 className="mb-8 text-2xl font-semibold tracking-tight">Inicia sesión</h1>
      <div>
        <label className="label" htmlFor="email">Correo</label>
        <input id="email" type="email" required autoComplete="email" className="field" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="password">Contraseña</label>
        <input id="password" type="password" required autoComplete="current-password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      <FormError error={error} />
      <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Entrando…" : "Entrar"}</button>
      <p className="text-center text-sm">
        <Link href="/recuperar" className="text-accent hover:underline">¿Olvidaste tu contraseña?</Link>
      </p>
      <p className="text-center text-sm text-muted">
        ¿No tienes cuenta? <Link href="/registro" className="text-accent hover:underline">Regístrate</Link>
      </p>
    </form>
  );
}
