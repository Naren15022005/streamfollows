"use client";

import { useEffect, useState } from "react";
import Link from "@/components/link";
import { ArrowLeft } from "lucide-react";
import { PLATFORMS, type Platform } from "@/lib/types";

/** Tono estable a partir de un texto, para avatares y portadas. */
export function hue(seed: string) {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}

export function Avatar({ name, className = "size-10 text-sm" }: { name: string; className?: string }) {
  const h = hue(name);
  const initials = name.replace(/^@/, "").split(/[\s_.]+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-full font-semibold ${className}`} style={{ background: `hsl(${h} 70% 92%)`, color: `hsl(${h} 55% 30%)` }}>
      {initials}
    </span>
  );
}

export function timeAgo(at: number) {
  const minutes = Math.max(1, Math.round((Date.now() - at) / 60000));
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 1440) return `${Math.round(minutes / 60)} h`;
  if (minutes < 10080) return `${Math.round(minutes / 1440)} d`;
  return new Date(at).toLocaleDateString("es", { day: "numeric", month: "short" });
}

export function PlatformTag({ platform }: { platform: Platform }) {
  const p = PLATFORMS[platform];
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted">
      <span aria-hidden className="size-1.5 rounded-full" style={{ background: p.color }} />
      {p.label}
    </span>
  );
}

/** Cabecera fija de la columna central. */
export function PageTitle({ title, hint, children }: { title: string; hint?: string; children?: React.ReactNode }) {
  return (
    <div className="sticky top-14 z-10 -mx-3 flex min-h-14 flex-wrap items-center justify-between gap-3 bg-canvas/95 px-4 py-2 backdrop-blur md:mx-0 md:px-1">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
        {hint && <p className="text-xs text-muted">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

/** Barra superior común de comunidad, perfil y publicación. */
export function BackHeader({ title, href }: { title: string; href: string }) {
  return (
    <div className="sticky top-14 z-10 -mx-3 flex h-14 items-center gap-3 bg-canvas/95 px-4 backdrop-blur md:mx-0 md:px-1">
      <Link href={href} aria-label="Volver" className="-ml-2 grid size-9 place-items-center rounded-full hover:bg-subtle">
        <ArrowLeft aria-hidden className="size-5" />
      </Link>
      <p className="min-w-0 truncate text-lg font-semibold tracking-tight">{title}</p>
    </div>
  );
}

export function Empty({ text, href, action }: { text: string; href?: string; action?: string }) {
  return (
    <div className="card px-6 py-14 text-center">
      <p className="text-sm text-muted">{text}</p>
      {href && action && <Link href={href} className="btn btn-primary mt-4">{action}</Link>}
    </div>
  );
}

export function FormError({ error }: { error: string | null }) {
  return error ? <p role="alert" className="text-sm text-danger">{error}</p> : null;
}

export function Loading() {
  // Red de seguridad: ninguna pantalla se queda en esqueletos para siempre.
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setSlow(true), 20_000);
    return () => clearTimeout(id);
  }, []);
  if (slow) {
    return (
      <div role="alert" className="card py-10 text-center">
        <p className="text-sm text-muted">Está tardando demasiado. Revisa tu conexión.</p>
        <button type="button" className="btn btn-primary mt-4" onClick={() => location.reload()}>Recargar</button>
      </div>
    );
  }
  return (
    <div role="status" aria-label="Cargando" className="animate-pulse space-y-3">
      {[0, 1, 2].map((i) => (
        <div key={i} aria-hidden className="card flex gap-3 p-4">
          <div className="size-10 shrink-0 rounded-full bg-line/70" />
          <div className="flex-1 space-y-2 pt-1">
            <div className="h-3 w-1/3 rounded bg-line/70" />
            <div className="h-3 w-4/5 rounded bg-line/70" />
          </div>
        </div>
      ))}
    </div>
  );
}
