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

function DeleteAccount({ username }: { username: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <section className="mt-6 border-t border-line pt-6">
      <h2 className="text-sm font-semibold text-danger">Eliminar cuenta</h2>
      <p className="mt-1 text-sm text-muted">Es irreversible. Tus comunidades pasan a otro miembro, o se eliminan si quedan vacías.</p>
      {!open ? (
        <button type="button" className="btn mt-3 text-danger" onClick={() => setOpen(true)}>Eliminar mi cuenta</button>
      ) : (
        <form
          className="mt-4 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            const err = await actions.deleteAccount(password, username);
            setBusy(false);
            setError(err);
            if (!err) router.push("/");
          }}
        >
          <div>
            <label className="label" htmlFor="confirm-user">Escribe tu usuario ({username}) para confirmar</label>
            <input id="confirm-user" className="field" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="confirm-password">Contraseña</label>
            <input id="confirm-password" type="password" autoComplete="current-password" className="field" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <FormError error={error} />
          <div className="flex gap-2">
            <button className="btn text-danger" disabled={busy || typed !== username || !password}>Eliminar definitivamente</button>
            <button type="button" className="btn" onClick={() => { setOpen(false); setError(null); }}>Cancelar</button>
          </div>
        </form>
      )}
    </section>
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
      <DeleteAccount username={me.handle} />
    </>
  );
}

export default function SettingsPage() {
  return <Guard>{(me) => <Settings me={me} />}</Guard>;
}
