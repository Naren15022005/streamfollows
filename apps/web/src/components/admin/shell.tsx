"use client";

import Link from "@/components/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, Bug, ShieldCheck, Flag, LifeBuoy, History, KeyRound, LayoutDashboard, Library, Repeat, UserPlus, Users } from "lucide-react";
import { useIsAdmin } from "@/lib/admin";
import { Logo } from "../logo";
import { NotFoundView } from "../not-found-view";
import { Loading } from "../ui";
import { MfaChallenge, useMfaLevel } from "./mfa";

const LINKS = [
  ["/admin", "Resumen", LayoutDashboard],
  ["/admin/solicitudes", "Solicitudes", UserPlus],
  ["/admin/usuarios", "Usuarios", Users],
  ["/admin/recuperar", "Recuperar contraseña", KeyRound],
  ["/admin/comunidades", "Comunidades", Library],
  ["/admin/reportes", "Reportes", Flag],
  ["/admin/reciprocidad", "Reciprocidad", Repeat],
  ["/admin/actividad", "Actividad", History],
  ["/admin/soporte", "Soporte", LifeBuoy],
  ["/admin/errores", "Errores", Bug],
  ["/admin/seguridad", "Seguridad", ShieldCheck],
] as const;

export function AdminShell({ children }: { children: React.ReactNode }) {
  const admin = useIsAdmin();
  const pathname = usePathname();
  const mfa = useMfaLevel(admin === true);

  if (admin === null) return <div className="p-8"><Loading /></div>;
  if (!admin) return <NotFoundView />;
  // Con un segundo factor inscrito, el panel exige el código antes de cargar.
  if (mfa.status === "loading") return <div className="p-8"><Loading /></div>;
  if (mfa.status === "challenge") return <MfaChallenge onDone={mfa.refresh} />;

  const title = LINKS.find(([href]) => href === pathname)?.[1] ?? "Administración";

  return (
    <div className="app-canvas min-h-screen">
      <div className="mx-auto max-w-[86rem] px-3 md:flex md:gap-8 md:px-4 xl:gap-10">
        <header className="py-3 md:sticky md:top-0 md:flex md:h-screen md:w-60 md:shrink-0 md:flex-col">
          <div className="px-3 py-2">
            <Logo />
            <p className="mt-1 text-xs text-muted">Administración</p>
          </div>
          <nav aria-label="Administración" className="mt-3 flex gap-1 overflow-x-auto md:flex-col md:overflow-visible">
            {LINKS.map(([href, label, Icon]) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  // En móvil el menú se desplaza: deja a la vista la sección actual.
                  ref={active ? (el: HTMLAnchorElement | null) => el?.scrollIntoView({ inline: "center", block: "nearest" }) : undefined}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 whitespace-nowrap rounded-full px-3 py-2 text-sm hover:bg-bg md:py-2.5 ${active ? "bg-bg font-semibold md:bg-transparent" : "text-ink/80"}`}
                >
                  <Icon aria-hidden className="size-5 shrink-0" strokeWidth={active ? 2.5 : 1.75} />
                  {label}
                </Link>
              );
            })}
          </nav>
          <Link href="/inicio" className="mt-2 inline-flex items-center gap-3 rounded-full px-3 py-2 text-sm text-muted hover:bg-bg md:mt-auto">
            <ArrowLeft aria-hidden className="size-5" /> Volver a la app
          </Link>
        </header>
        <main className="min-w-0 flex-1 pb-12 pt-3 md:max-w-5xl">
          <h1 className="mb-4 px-1 text-xl font-semibold tracking-tight">{title}</h1>
          {children}
        </main>
      </div>
    </div>
  );
}
