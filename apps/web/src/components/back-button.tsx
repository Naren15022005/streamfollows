"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

// `canGoBack` solo cuenta páginas de este mismo sitio; `history.length` incluiría las de fuera.
const canGoBack = () => (window as { navigation?: { canGoBack: boolean } }).navigation?.canGoBack ?? false;

/** Vuelve a la página anterior; si se llegó directo, va al inicio. */
export function BackButton() {
  const router = useRouter();
  return (
    <button type="button" onClick={() => (canGoBack() ? router.back() : router.push("/"))} className="btn rounded-full border-transparent bg-canvas pl-3 pr-4">
      <ArrowLeft aria-hidden className="size-4" /> Volver
    </button>
  );
}
