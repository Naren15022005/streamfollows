"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { FormError, Loading } from "@/components/ui";
import { errorMessage } from "@/lib/errors";
import { supabase } from "@/lib/supabase";

type Contact = { id: string; username: string; display_name: string; email: string };

export default function RecoverAccount() {
  return (
    <Suspense fallback={<Loading />}>
      <Recover />
    </Suspense>
  );
}

function Recover() {
  const [login, setLogin] = useState(useSearchParams().get("login") ?? "");
  const [user, setUser] = useState<Contact | null>(null);
  const [password, setPassword] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    setUser(null);
    setPassword(null);
    setCopied(false);
    const { data, error } = await supabase().rpc("admin_contact", { p_login: login.trim().replace(/^@/, "") });
    const found = (data as Contact[] | null)?.[0] ?? null;
    setError(error ? errorMessage(error) : found ? null : "No hay ninguna cuenta con ese usuario o correo.");
    setUser(found);
  }

  async function generate(u: Contact) {
    if (!confirm(`¿Generar una contraseña temporal para @${u.username}? La actual dejará de funcionar y se cerrarán sus sesiones.`)) return;
    setBusy(true);
    const { data, error } = await supabase().rpc("admin_set_temp_password", { p_user: u.id });
    setBusy(false);
    setError(error ? errorMessage(error) : null);
    if (!error) setPassword(data as string);
  }

  return (
    <div className="card max-w-md p-4">
      <p className="mb-4 text-sm text-muted">Antes de generar una contraseña, comprueba que quien la pide es el dueño de la cuenta.</p>
      <form className="flex gap-2" onSubmit={search}>
        <input aria-label="Usuario o correo" placeholder="Usuario o correo" required className="field" value={login} onChange={(e) => setLogin(e.target.value)} />
        <button className="btn">Buscar</button>
      </form>
      <FormError error={error} />

      {user && (
        <div className="mt-6 text-sm">
          <p className="font-medium">@{user.username}</p>
          <p className="text-muted">{user.email}</p>
          {!password && (
            <button type="button" className="btn btn-primary mt-4" disabled={busy} onClick={() => generate(user)}>Generar contraseña temporal</button>
          )}
          {password && (
            <div role="status" className="mt-4 space-y-3 rounded-xl bg-subtle p-4">
              <p>Contraseña temporal (solo se muestra ahora). Vence en 24 horas, salvo en cuentas de administrador:</p>
              <p className="select-all font-mono text-lg">{password}</p>
              <p className="font-medium text-danger">Entrégala solo al dueño de la cuenta.</p>
              <button type="button" className="btn" onClick={() => navigator.clipboard.writeText(password).then(() => setCopied(true), () => setError("No se pudo copiar. Selecciónala a mano."))}>
                {copied ? "Copiada" : "Copiar"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
