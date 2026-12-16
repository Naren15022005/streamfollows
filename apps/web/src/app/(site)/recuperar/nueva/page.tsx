"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FormError } from "@/components/ui";
import { actions } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { validateNewPassword } from "@/lib/validation";

// Supabase abre esta página desde el enlace del correo y crea una sesión temporal.
type Status = "checking" | "ready" | "invalid";

export default function NewPassword() {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let active = true;
    supabase().auth.getSession().then(({ data }) => {
      if (active) setStatus(data.session ? "ready" : "invalid");
    });
    return () => {
      active = false;
    };
  }, []);

  if (status === "checking") {
    return <p role="status" className="py-24 text-center text-sm text-muted">Comprobando el enlace…</p>;
  }

  if (status === "invalid") {
    return (
      <div className="mx-auto max-w-sm py-24 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Enlace no válido</h1>
        <p className="mt-3 text-sm text-muted">El enlace caducó o ya se usó. Pide uno nuevo.</p>
        <Link href="/recuperar" className="btn mt-6">Pedir enlace nuevo</Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="mx-auto max-w-sm py-24 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">Contraseña actualizada</h1>
        <p className="mt-3 text-sm text-muted">Ya puedes seguir usando tu cuenta.</p>
        <button className="btn btn-primary mt-6" onClick={() => router.push("/inicio")}>Ir a inicio</button>
      </div>
    );
  }

  return (
    <form
      className="mx-auto max-w-sm space-y-4 py-20"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        const invalid = validateNewPassword(password, confirm);
        if (invalid) return setError(invalid);
        setBusy(true);
        const err = await actions.changePassword(password);
        setBusy(false);
        setError(err);
        if (!err) setDone(true);
      }}
    >
      <h1 className="mb-8 text-2xl font-semibold tracking-tight">Elige una contraseña nueva</h1>
      <div>
        <label className="label" htmlFor="password">Contraseña nueva</label>
        <input id="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} />
        <p id="password-hint" className="mt-1 text-xs text-muted">Mínimo 8 caracteres.</p>
      </div>
      <div>
        <label className="label" htmlFor="confirm">Repite la contraseña</label>
        <input id="confirm" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className="field" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </div>
      <FormError error={error} />
      <button className="btn btn-primary w-full" disabled={busy}>{busy ? "Guardando…" : "Guardar contraseña"}</button>
    </form>
  );
}
