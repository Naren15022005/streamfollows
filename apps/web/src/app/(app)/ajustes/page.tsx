"use client";

import { PendingLock } from "@/components/pending";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AppearanceSettings } from "@/components/appearance-settings";
import { AlertSettings } from "@/components/alert-settings";
import { BlockedList } from "@/components/blocked-list";
import { Guard } from "@/components/guard";
import { DmSettings } from "@/components/messages";
import { FormError, PageTitle } from "@/components/ui";
import { actions } from "@/lib/store";
import Link from "@/components/link";
import { PasswordInput } from "@/components/password-input";
import type { User } from "@/lib/types";

function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="card space-y-4 p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const err = await actions.changePassword(current, password);
        setBusy(false);
        setError(err);
        setSaved(!err);
        if (!err) {
          setCurrent("");
          setPassword("");
        }
      }}
    >
      <div>
        <h2 className="text-sm font-semibold">Contraseña</h2>
        <p className="mt-1 text-sm text-muted">Si entraste con una contraseña temporal, cámbiala aquí.</p>
      </div>
      <div>
        <label className="label" htmlFor="current-password">Contraseña actual (o la temporal)</label>
        <PasswordInput id="current-password" required autoComplete="current-password" value={current} onChange={(e) => { setCurrent(e.target.value); setSaved(false); }} />
      </div>
      <div>
        <label className="label" htmlFor="password">Contraseña nueva</label>
        <PasswordInput id="password" required minLength={8} maxLength={72} autoComplete="new-password" value={password} onChange={(e) => { setPassword(e.target.value); setSaved(false); }} />
      </div>
      <FormError error={error} />
      {saved && <p role="status" className="text-sm text-ok">Contraseña actualizada.</p>}
      <button className="btn" disabled={busy}>{busy ? "Comprobando…" : "Cambiar contraseña"}</button>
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
    <section className="card p-4">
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

function AccountSettings({ me }: { me: User }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      <PendingLock><AlertSettings userId={me.id} />
      <DmSettings userId={me.id} /></PendingLock>
      <PasswordForm />
          <p className="text-sm text-muted">¿Algo no funciona? <Link href="/soporte" className="font-medium text-accent hover:underline">Soporte</Link></p>
      <div className="card flex items-center justify-between gap-4 p-4">
        <p className="text-sm">Cerrar la sesión en este navegador.</p>
        <button type="button" className="btn" onClick={async () => { const err = await actions.signOut(); setError(err); if (!err) router.push("/"); }}>Cerrar sesión</button>
      </div>
      <FormError error={error} />
      <BlockedList />
      <DeleteAccount username={me.handle} />
    </>
  );
}

function Settings({ me }: { me: User }) {
  const [tab, setTab] = useState<"general" | "cuenta">("general");
  return (
    <>
      <PageTitle title="Ajustes" />
      <div role="group" aria-label="Secciones de ajustes" className="flex gap-5 border-b border-ink/10 px-1 sm:gap-8">
        {([["general", "General"], ["cuenta", "Cuenta"]] as const).map(([key, label]) => (
          <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)} className={`relative -mb-px min-h-11 whitespace-nowrap text-[15px] transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-t-full after:bg-ink ${tab === key ? "font-semibold text-ink" : "font-medium text-muted after:scale-x-0 hover:text-ink"}`}>
            {label}
          </button>
        ))}
      </div>
      {tab === "general" ? <AppearanceSettings /> : <AccountSettings me={me} />}
    </>
  );
}

export default function SettingsPage() {
  return <Guard>{(me) => <Settings me={me} />}</Guard>;
}
