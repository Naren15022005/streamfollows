"use client";

import { useEffect } from "react";
import { reportError } from "@/lib/report-error";
import Link from "./link";

/** Pantalla de recuperación cuando algo falla al pintar una página. */
export function RouteError({ error, retry }: { error?: Error; retry: () => void }) {
  useEffect(() => {
    if (error) void reportError(error);
  }, [error]);
  return (
    <div role="alert" className="py-16 text-center">
      <p className="font-semibold">Algo salió mal</p>
      <p className="mt-1 text-sm text-muted">No pudimos mostrar esta página.</p>
      <div className="mt-4 flex justify-center gap-2">
        <button type="button" className="btn btn-primary" onClick={() => retry()}>Reintentar</button>
        <Link href="/" className="btn">Ir al inicio</Link>
      </div>
    </div>
  );
}
