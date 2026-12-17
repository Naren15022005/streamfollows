"use client";

import Link from "@/components/link";
import { useDb } from "@/lib/store";

const PENDING_TEXT = "Tu cuenta está pendiente de aprobación del administrador";

/** Desactiva los botones y campos que contiene mientras la cuenta no esté aprobada. */
export function PendingLock({ children }: { children: React.ReactNode }) {
  const db = useDb();
  const locked = db.pending || db.mustChangePassword;
  return (
    <fieldset disabled={locked} aria-describedby={locked ? "account-notice" : undefined} className="contents">
      {children}
    </fieldset>
  );
}

export function PendingNotice() {
  const db = useDb();
  if (db.mustChangePassword) {
    return (
      <div id="account-notice" role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-accent-soft px-4 py-3 text-sm">
        <p className="min-w-0 flex-1 basis-56">Cambia tu contraseña temporal para volver a publicar e interactuar.</p>
        <Link href="/ajustes" className="btn btn-primary">Cambiarla</Link>
      </div>
    );
  }
  if (!db.pending) return null;
  return (
    <p id="account-notice" role="status" className="rounded-lg bg-accent-soft px-4 py-3 text-sm">
      {PENDING_TEXT}. El administrador revisará tu cuenta; mientras tanto puedes mirar.
    </p>
  );
}
