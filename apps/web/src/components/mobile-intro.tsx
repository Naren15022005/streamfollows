"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { HeroDemo } from "@/components/hero-demo";
import { useHasSession } from "@/components/site-account";

const KEY = "sf-intro";
const noop = () => () => {};
const wasSeen = () => {
  try {
    return sessionStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

/** En móvil la portada empieza con la demostración a pantalla completa y luego pasa al acceso. */
export function MobileIntro() {
  const seen = useSyncExternalStore(noop, wasSeen, () => false);
  const signedIn = useHasSession();
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);
  const active = !seen && !signedIn && !gone;

  const leave = useCallback(() => {
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {}
    setLeaving(true);
    setTimeout(() => setGone(true), 500);
  }, []);

  // Mientras cubre la pantalla, el formulario de debajo no recibe el foco.
  useEffect(() => {
    const form = document.getElementById("home-access");
    if (!form || !active || leaving || !matchMedia("(max-width: 1023px)").matches) return;
    form.inert = true;
    return () => { form.inert = false; };
  }, [active, leaving]);

  if (!active) return null;

  return (
    <div className={`fixed inset-0 z-50 flex h-dvh flex-col bg-bg p-4 transition duration-500 motion-reduce:transition-none lg:hidden ${leaving ? "pointer-events-none -translate-y-8 opacity-0" : ""}`}>
      <button type="button" onClick={leave} className="h-10 self-end px-2 text-sm font-medium text-muted">Saltar</button>
      <div className="min-h-0 flex-1">
        <HeroDemo phaseMs={550} onEnd={leave} />
      </div>
      <button type="button" onClick={leave} className="btn btn-primary mt-3 h-12 w-full shrink-0 rounded-full text-base">Empezar</button>
    </div>
  );
}
