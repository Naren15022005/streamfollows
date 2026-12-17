"use client";

import { AuthHeading } from "@/components/auth-heading";
import Link from "@/components/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PasswordInput } from "@/components/password-input";
import { FormError } from "@/components/ui";
import { actions } from "@/lib/store";
import { validateSignUp } from "@/lib/validation";

const FIELDS = [
  { key: "username", label: "Usuario", type: "text", autoComplete: "username", minLength: 3, maxLength: 24, pattern: "[A-Za-z0-9_]+", hint: "Letras, números y guion bajo." },
  { key: "email", label: "Correo", type: "email", autoComplete: "email", maxLength: 120 },
  { key: "password", label: "Contraseña", type: "password", autoComplete: "new-password", minLength: 8, maxLength: 72, hint: "Mínimo 8 caracteres." },
] as const;

export default function SignUp() {
  const router = useRouter();
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [accepted, setAccepted] = useState(false);

  if (sent) {
    return (
      <div className="text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Cuenta creada</h1>
        <p className="mt-3 text-sm text-muted">El administrador revisará tu cuenta.</p>
        <Link href="/entrar" className="btn mt-6">Ir a iniciar sesión</Link>
      </div>
    );
  }

  return (
    <form
      className="space-y-3"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        const invalid = validateSignUp(form);
        if (invalid) return setError(invalid);
        if (!accepted) return setError("Acepta el aviso de privacidad para continuar.");
        setBusy(true);
        const { error: err, confirm } = await actions.signUp({ ...form, email: form.email.trim() });
        setBusy(false);
        setError(err);
        if (err) return;
        if (confirm) setSent(true);
        else router.push("/inicio");
      }}
    >
      <AuthHeading as="h1" title="Crea tu cuenta" hint="El administrador la aprobará antes de que puedas publicar." />
      {FIELDS.map(({ key, label, ...props }) => {
        const input = {
          id: key,
          required: true,
          placeholder: label,
          "aria-describedby": "hint" in props ? `${key}-hint` : undefined,
          autoComplete: props.autoComplete,
          minLength: "minLength" in props ? props.minLength : undefined,
          maxLength: props.maxLength,
          pattern: "pattern" in props ? props.pattern : undefined,
          value: form[key],
          onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value }),
        };
        return (
          <div key={key} className="[&_input]:h-12 [&_input]:rounded-xl [&_input]:border-transparent [&_input]:bg-canvas [&_input]:pl-4 [&_input:focus]:bg-bg">
            <label className="sr-only" htmlFor={key}>{label}</label>
            {props.type === "password" ? <PasswordInput {...input} /> : <input {...input} type={props.type} className="field" />}
            {"hint" in props && <p id={`${key}-hint`} className="mt-1.5 px-1 text-xs text-muted">{props.hint}</p>}
          </div>
        );
      })}
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" required className="mt-1" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
        <span>He leído y acepto el <Link href="/privacidad" target="_blank" className="text-accent underline">aviso de privacidad</Link>.</span>
      </label>
      <FormError error={error} />
      <button className="btn btn-primary h-12 w-full rounded-full text-base" disabled={busy}>{busy ? "Creando…" : "Crear cuenta"}</button>
      <p className="!mt-6 text-center text-sm text-muted">
        ¿Ya tienes cuenta? <Link href="/entrar" className="font-medium text-accent hover:underline">Inicia sesión</Link>
      </p>
    </form>
  );
}
