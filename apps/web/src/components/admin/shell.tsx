"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useIsAdmin } from "@/lib/admin";
import { Logo } from "../logo";
import { NotFoundView } from "../not-found-view";
import { Loading } from "../ui";

const LINKS = [
  ["/admin", "Resumen"],
  ["/admin/usuarios", "Usuarios"],
  ["/admin/comunidades", "Comunidades"],
  ["/admin/reportes", "Reportes"],
  ["/admin/actividad", "Actividad"],
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const admin = useIsAdmin();
  const pathname = usePathname();

  if (admin === null) return <div className="p-8"><Loading /></div>;
  if (!admin) return <NotFoundView />;

  return (
    <div className="mx-auto max-w-6xl px-4">
      <header className="flex h-16 items-center justify-between">
        <div className="flex items-center gap-3">
          <Logo />
          <span className="text-sm text-muted">Administración</span>
        </div>
        <Link href="/inicio" className="text-sm text-muted hover:text-ink">Volver a la app</Link>
      </header>
      <nav aria-label="Administración" className="flex gap-6 overflow-x-auto border-b border-line">
        {LINKS.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? "page" : undefined}
            className={`-mb-px whitespace-nowrap border-b-2 py-3 text-sm ${pathname === href ? "border-ink font-medium" : "border-transparent text-muted hover:text-ink"}`}
          >
            {label}
          </Link>
        ))}
      </nav>
      <main className="py-10">{children}</main>
    </div>
  );
}
