"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Guard } from "@/components/guard";
import { FormError, PageTitle } from "@/components/ui";
import { actions } from "@/lib/store";
import type { User } from "@/lib/types";

function PasswordForm() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  return (
    <form
      className="mt-6 space-y-4 border-t border-line pt-6"
      onSubmit={async (e) => {
        e.preventDefault();
        const err = await actions.changePassword(password);
        setError(err);
        setSaved(!err);
        if (!err) setPassword("");
      }}
    >
      <div>
        <label className="label" htmlFor="password">Contraseña nueva</label>
        <input id="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className="field" value={password} onChange={(e) => { setPassword(e.target.value); setSaved(false); }} />
      </div>
      <FormError error={error} />
      {saved && <p role="status" className="text-sm text-ok">Contraseña actualizada.</p>}
      <button className="btn">Cambiar contraseña</button>
    </form>
  );
}

function Settings({ me }: { me: User }) {
  const router = useRouter();
  const [name, setName] = useState(me.name);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  return (
    <>
      <PageTitle title="Ajustes" />
      <form
        className="space-y-4 py-2"
        onSubmit={async (e) => {
          e.preventDefault();
          const err = await actions.rename(name);
          setError(err);
          setSaved(!err);
        }}
      >
        <div>
          <label className="label" htmlFor="name">Nombre visible</label>
          <input id="name" className="field" required minLength={3} maxLength={60} value={name} onChange={(e) => { setName(e.target.value); setSaved(false); }} />
        </div>
        <FormError error={error} />
        {saved && <p role="status" className="text-sm text-ok">Guardado.</p>}
        <button className="btn btn-primary">Guardar</button>
      </form>
      <PasswordForm />
      <div className="mt-6 flex items-center justify-between gap-4 border-t border-line pt-6">
        <p className="text-sm">Cerrar la sesión en este navegador.</p>
        <button type="button" className="btn" onClick={async () => { const err = await actions.signOut(); setError(err); if (!err) router.push("/"); }}>Cerrar sesión</button>
      </div>
    </>
  );
}

export default function SettingsPage() {
  return <Guard>{(me) => <Settings me={me} />}</Guard>;
}
