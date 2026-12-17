"use client";

import Link from "@/components/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PasswordInput } from "@/components/password-input";
import { FormError } from "@/components/ui";
import { validateSignIn } from "@/lib/validation";

/** Formulario de acceso, compartido por la portada y /entrar. */
export function SignInForm({ heading }: { heading: React.ReactNode }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="space-y-3"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        const invalid = validateSignIn(email, password);
        if (invalid) return setError(invalid);
        setBusy(true);
        // Se carga al enviar para que la portada no arrastre el cliente de datos.
        const { actions } = await import("@/lib/store");
        const err = await actions.signIn(email.trim(), password);
        setBusy(false);
        setError(err);
        if (!err) router.push("/inicio");
      }}
    >
      {heading}
      <div>
        <label className="sr-only" htmlFor="email">Correo</label>
        <input id="email" type="email" required autoComplete="email" placeholder="Correo" className="field h-12 rounded-xl border-transparent bg-canvas px-4 focus:bg-bg" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="[&_input]:h-12 [&_input]:rounded-xl [&_input]:border-transparent [&_input]:bg-canvas [&_input]:pl-4 [&_input:focus]:bg-bg">
        <label className="sr-only" htmlFor="password">Contraseña</label>
        <PasswordInput id="password" required autoComplete="current-password" placeholder="Contraseña" value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      <FormError error={error} />
      <button className="btn btn-primary h-12 w-full rounded-full text-base" disabled={busy}>{busy ? "Entrando…" : "Entrar"}</button>
      <p className="text-center text-sm"><Link href="/soporte?tipo=access" className="inline-flex min-h-11 items-center text-accent hover:underline">¿No puedes entrar?</Link></p>
      <div className="!mt-8 rounded-2xl bg-accent-soft p-4 text-center">
        <p className="text-sm font-medium">¿No tienes cuenta?</p>
        <Link href="/registro" className="btn mt-3 h-11 w-full rounded-full border-transparent text-accent">Crear cuenta</Link>
      </div>
    </form>
  );
}
