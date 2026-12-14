import Link from "next/link";
import { PLATFORMS, type Platform } from "@/lib/types";

/** Tono estable a partir de un texto, para avatares y portadas. */
export function hue(seed: string) {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}

export function Avatar({ name, className = "size-10 text-sm" }: { name: string; className?: string }) {
  const h = hue(name);
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-full font-semibold ${className}`} style={{ background: `hsl(${h} 70% 92%)`, color: `hsl(${h} 55% 30%)` }}>
      {initials}
    </span>
  );
}

export function Cover({ seed }: { seed: string }) {
  const h = hue(seed);
  return <div aria-hidden className="-mx-4 h-32 sm:h-40" style={{ background: `linear-gradient(120deg, hsl(${h} 65% 82%), hsl(${(h + 60) % 360} 70% 91%))` }} />;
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
    <div className="sticky top-14 z-10 -mx-4 mb-4 flex min-h-14 flex-wrap items-center justify-between gap-3 border-b border-line bg-bg/90 px-4 py-2 backdrop-blur md:top-0">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
        {hint && <p className="text-xs text-muted">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

export function Empty({ text, href, action }: { text: string; href?: string; action?: string }) {
  return (
    <div className="px-6 py-14 text-center">
      <p className="text-sm text-muted">{text}</p>
      {href && action && <Link href={href} className="btn btn-primary mt-4">{action}</Link>}
    </div>
  );
}

export function FormError({ error }: { error: string | null }) {
  return error ? <p role="alert" className="text-sm text-danger">{error}</p> : null;
}

export function Loading() {
  return (
    <div role="status" aria-label="Cargando" className="animate-pulse space-y-6 py-6">
      {[0, 1, 2].map((i) => (
        <div key={i} aria-hidden className="flex gap-3">
          <div className="size-10 shrink-0 rounded-full bg-subtle" />
          <div className="flex-1 space-y-2 pt-1">
            <div className="h-3 w-1/3 rounded bg-subtle" />
            <div className="h-3 w-4/5 rounded bg-subtle" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DemoBadge() {
  return <span className="rounded-md bg-accent-soft px-1.5 py-0.5 text-[11px] font-semibold text-accent">Demo</span>;
}
