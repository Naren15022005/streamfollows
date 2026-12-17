"use client";

import { useEffect } from "react";

const hasSession = () => Object.keys(localStorage).some((k) => k.startsWith("sb-") && k.endsWith("-auth-token"));

/** Recoge los fallos que no atrapa ninguna pantalla de error. */
export function ErrorReporter() {
  useEffect(() => {
    const send = (error: unknown) => {
      if (hasSession()) void import("@/lib/report-error").then((m) => m.reportError(error));
    };
    const onError = (e: ErrorEvent) => send(e.error ?? e.message);
    const onRejection = (e: PromiseRejectionEvent) => send(e.reason);
    addEventListener("error", onError);
    addEventListener("unhandledrejection", onRejection);
    return () => {
      removeEventListener("error", onError);
      removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}
