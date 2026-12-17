import Link from "next/link";
import { PLATFORMS, type Platform } from "@/lib/types";

export function Avatar({ name, className = "size-8 text-xs" }: { name: string; className?: string }) {
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-full border border-line bg-subtle font-semibold text-muted ${className}`}>
      {name.slice(0, 2).toUpperCase()}
    </span>
  );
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

export function PageTitle({ title, hint, children }: { title: string; hint?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

export function Empty({ text, href, action }: { text: string; href?: string; action?: string }) {
  return (
    <div className="panel px-6 py-10 text-center">
      <p className="text-sm text-muted">{text}</p>
      {href && action && <Link href={href} className="btn mt-4">{action}</Link>}
    </div>
  );
}

export function FormError({ error }: { error: string | null }) {
  return error ? <p role="alert" className="text-sm text-danger">{error}</p> : null;
}

export const Loading = () => <p className="text-sm text-muted">Cargando…</p>;
