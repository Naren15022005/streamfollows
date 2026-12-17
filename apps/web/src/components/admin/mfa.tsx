"use client";

import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "@/lib/errors";
import { supabase } from "@/lib/supabase";
import { FormError, Loading } from "../ui";

type Status = "loading" | "ok" | "challenge";

/** Nivel de verificación de la sesión: pide código solo si hay un factor inscrito y la sesión aún no lo usó. */
export function useMfaLevel(enabled: boolean) {
  const [status, setStatus] = useState<Status>("loading");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!enabled) return;
    let live = true;
    supabase()
      .auth.mfa.getAuthenticatorAssuranceLevel()
      .then(({ data }) => {
        if (live) setStatus(data && data.nextLevel === "aal2" && data.currentLevel !== "aal2" ? "challenge" : "ok");
      });
    return () => {
      live = false;
    };
  }, [enabled, version]);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  return { status: enabled ? status : "ok", refresh };
}

type Factor = { id: string; friendly_name?: string; status: string };

async function verifiedTotp(): Promise<{ factor: Factor | null; error: string | null }> {
  const { data, error } = await supabase().auth.mfa.listFactors();
  if (error) return { factor: null, error: errorMessage(error) };
  return { factor: (data.totp as Factor[])[0] ?? null, error: null };
}

/** Pide el código de 6 cifras de la app de autenticación. */
function CodeForm({ factorId, label, onDone }: { factorId: string; label: string; onDone: () => void }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        const { error } = await supabase().auth.mfa.challengeAndVerify({ factorId, code: code.trim() });
        setBusy(false);
        if (error) return setError(errorMessage(error));
        setError(null);
        onDone();
      }}
    >
      <div>
        <label className="label" htmlFor="mfa-code">Código de 6 cifras</label>
        <input id="mfa-code" className="field max-w-48 tracking-widest" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required autoFocus value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
      </div>
      <FormError error={error} />
      <button className="btn btn-primary" disabled={busy || code.length !== 6}>{busy ? "Comprobando…" : label}</button>
    </form>
  );
}

/** Pantalla previa al panel cuando la sesión todavía no usó el segundo factor. */
export function MfaChallenge({ onDone }: { onDone: () => void }) {
  const [factor, setFactor] = useState<Factor | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    verifiedTotp().then((r) => {
      setFactor(r.factor);
      setError(r.error);
    });
  }, []);

  return (
    <div className="mx-auto max-w-sm px-4 py-16">
      <h1 className="text-xl font-semibold tracking-tight">Verificación en dos pasos</h1>
      <p className="mt-2 text-sm text-muted">Abre tu app de autenticación y escribe el código de Stream Follows para entrar al panel.</p>
      <div className="card mt-6 p-4">
        {factor === undefined ? <Loading /> : factor ? <CodeForm factorId={factor.id} label="Verificar" onDone={onDone} /> : <FormError error={error ?? "No encontramos tu factor de verificación."} />}
      </div>
    </div>
  );
}

type Enrollment = { id: string; qr: string; secret: string };

/** Alta, comprobación y baja del segundo factor (TOTP) de la cuenta de administración. */
export function SecurityPanel() {
  const [factor, setFactor] = useState<Factor | null | undefined>(undefined);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await verifiedTotp();
    setFactor(r.factor);
    setError(r.error);
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function start() {
    setBusy(true);
    // Un alta a medias bloquearía la siguiente: se limpian antes.
    const { data: all } = await supabase().auth.mfa.listFactors();
    for (const f of (all?.all ?? []).filter((f) => f.status === "unverified")) await supabase().auth.mfa.unenroll({ factorId: f.id });
    const { data, error } = await supabase().auth.mfa.enroll({ factorType: "totp", friendlyName: `Administración ${new Date().toISOString().slice(0, 10)}` });
    setBusy(false);
    if (error) return setError(errorMessage(error));
    setError(null);
    setEnrollment({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  }

  async function remove(f: Factor) {
    if (!confirm("¿Quitar la verificación en dos pasos? El panel volverá a pedir solo tu contraseña.")) return;
    setBusy(true);
    const { error } = await supabase().auth.mfa.unenroll({ factorId: f.id });
    setBusy(false);
    setError(error ? errorMessage(error) : null);
    if (!error) await load();
  }

  if (factor === undefined) return <Loading />;

  return (
    <section className="card max-w-xl space-y-4 p-4">
      <div>
        <h2 className="text-sm font-semibold">Verificación en dos pasos</h2>
        <p className="mt-1 text-sm text-muted">Con ella activa, además de tu contraseña, el panel pide un código de tu app de autenticación (Google Authenticator, Authy, 1Password…).</p>
      </div>
      {factor && !enrollment ? (
        <>
          <p role="status" className="rounded-lg bg-ok-soft px-4 py-3 text-sm text-ok">Activada. El panel te pedirá el código cada vez que inicies sesión.</p>
          <button type="button" className="btn text-danger" disabled={busy} onClick={() => remove(factor)}>Quitar verificación</button>
        </>
      ) : enrollment ? (
        <div className="space-y-4">
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            <li>Escanea el código QR con tu app de autenticación.</li>
            <li>Escribe el código de 6 cifras que muestra para confirmarlo.</li>
          </ol>
          {/* El QR lo genera el servicio de autenticación como imagen incrustada. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={enrollment.qr} alt="Código QR para la app de autenticación" className="size-44 rounded-lg bg-white p-2" />
          <p className="text-sm text-muted">¿No puedes escanear? Escribe esta clave en la app: <code className="select-all break-all rounded bg-subtle px-1.5 py-0.5 text-ink">{enrollment.secret}</code></p>
          <CodeForm factorId={enrollment.id} label="Activar" onDone={() => { setEnrollment(null); void load(); }} />
          <button type="button" className="btn" onClick={() => setEnrollment(null)}>Cancelar</button>
        </div>
      ) : (
        <button type="button" className="btn btn-primary" disabled={busy} onClick={start}>Activar verificación</button>
      )}
      <FormError error={error} />
    </section>
  );
}
