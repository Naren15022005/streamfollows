"use client";

import "./globals.css";
import { useEffect } from "react";
import { reportError } from "@/lib/report-error";

/** Último recurso: falla el propio layout raíz. */
export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    void reportError(error);
  }, [error]);
  return (
    <html lang="es">
      <body>
        <title>Algo salió mal</title>
        <div role="alert" className="px-4 py-24 text-center">
          <p className="font-semibold">Algo salió mal</p>
          <button type="button" className="btn btn-primary mt-4" onClick={() => retry()}>Reintentar</button>
        </div>
      </body>
    </html>
  );
}
