"use client";

import { useDb } from "@/lib/store";

export function LoadError() {
  return useDb().loadError ? (
    <p role="alert" className="panel mb-4 p-3 text-sm text-danger">
      No pudimos cargar los datos. Recarga la página.
    </p>
  ) : null;
}
