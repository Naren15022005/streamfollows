"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormError } from "@/components/ui";
import { actions } from "@/lib/store";
import { validateSignUp } from "@/lib/validation";

const FIELDS = [
  { key: "name", label: "Nombre", type: "text", autoComplete: "name", minLength: 3, maxLength: 60 },
  { key: "username", label: "Usuario", type: "text", autoComplete: "username", minLength: 3, maxLength: 24, pattern: "[A-Za-z0-9_]+", hint: "Letras, números y guion bajo." },
  { key: "email", label: "Correo", type: "email", autoComplete: "email", maxLength: 120 },
  { key: "password", label: "Contraseña", type: "password", autoComplete: "new-password", minLength: 8, maxLength: 72, hint: "Mínimo 8 caracteres." },
] as const;

export default function SignUp() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", username: "", email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  if (sent) {
    return (
      <div className="mx-auto max-w-sm py-24 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Revisa tu correo</h1>
        <p className="mt-3 text-sm text-muted">Enviamos un enlace a {form.email} para confirmar tu cuenta.</p>
        <Link href="/entrar" className="btn mt-6">Ir a iniciar sesión</Link>
      </div>
    );
  }

  return (
    <form
      className="mx-auto max-w-sm space-y-4 py-16"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        const invalid = validateSignUp(form);
        if (invalid) return setError(invalid);
        setBusy(true);
        const { error: err, confirm } = await actions.signUp({ ...form, name: form.name.trim(), email: form.email.trim() });
        setBusy(false);
        setError(err);
        if (err) return;
        if (confirm) setSent(true);
        else router.push("/inicio");
      }}
    >
      <h1 className="mb-8 text-2xl font-semibold tracking-tight">Crea tu cuenta</h1>
      {FIELDS.map(({ key, label, ...props }) => (
        <div key={key}>
          <label className="label" htmlFor={key}>{label}</label>
          <input
            id={key}
            required
            className="field"
            {...("hint" in props ? { "aria-describedby": `${key}-hint` } : {})}
            type={props.type}
            autoComplete={props.autoComplete}
            minLength={"minLength" in props ? props.minLength : undefined}
            maxLength={props.maxLength}
            pattern={"pattern" in props ? props.pattern : undefined}
            value={form[key]}
            onChange={(e) => setForm({ ...form, [key]: e.target.value })}
          />
          {"hint" in props && <p id={`${key}-hint`} className="mt-1 text-xs text-muted">{props.hint}</p>}
        </div>
      ))}
      <FormError error={error} />
      <p className="text-center text-xs text-muted">
        Al crear tu cuenta aceptas la <Link href="/privacidad" className="text-accent hover:underline">política de privacidad</Link>.
      </p>
      <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Creando…" : "Crear cuenta"}</button>
      <p className="text-center text-xs text-muted">
        Al registrarte aceptas el <Link href="/privacidad" className="underline">aviso de privacidad</Link>.
      </p>
      <p className="text-center text-sm text-muted">
        ¿Ya tienes cuenta? <Link href="/entrar" className="text-accent hover:underline">Inicia sesión</Link>
      </p>
    </form>
  );
}
