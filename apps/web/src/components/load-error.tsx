"use client";

import { reload, useDb } from "@/lib/store";

/** Si la carga falló y no hay datos, sustituye al contenido y ofrece reintentar. */
export function LoadError({ children }: { children: React.ReactNode }) {
  const db = useDb();
  if (!db.loadError) return <>{children}</>;
  return (
    <>
      <div role="alert" className="py-10 text-center">
        <p className="text-sm text-muted">No pudimos cargar los datos. Revisa tu conexión.</p>
        <button type="button" className="btn btn-primary mt-4" onClick={() => reload()}>Reintentar</button>
      </div>
      {db.users.length > 0 && children}
    </>
  );
}
