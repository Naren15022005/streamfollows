"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, CircleHelp, Compass, LogIn, Gamepad2, Home, PenSquare, Settings, Shield, User, Users } from "lucide-react";
import { useIsAdmin } from "@/lib/admin";
import { useDb } from "@/lib/store";
import { Logo } from "./logo";
import { UnreadDot } from "./unread-dot";
import { Avatar } from "./ui";

// `mobile` marca las que caben en la barra inferior.
const LINKS = [
  { href: "/inicio", label: "Inicio", icon: Home, match: ["/inicio", "/p/"], mobile: true },
  { href: "/comunidades", label: "Explorar", icon: Compass, match: ["/comunidades", "/c/"], mobile: true },
  { href: "/grupos", label: "Buscar grupo", icon: Gamepad2, match: ["/grupos"], mobile: true },
  { href: "/jugadores", label: "Jugadores", icon: Users, match: ["/jugadores"], mobile: false },
  { href: "/notificaciones", label: "Notificaciones", icon: Bell, match: ["/notificaciones"], mobile: true },
  { href: "/publicar", label: "Publicar", icon: PenSquare, match: ["/publicar"], mobile: false },
  { href: "/perfil", label: "Perfil", icon: User, match: ["/perfil", "/u/"], mobile: true },
  { href: "/ajustes", label: "Ajustes", icon: Settings, match: ["/ajustes"], mobile: false },
];

/** `rail` es la columna de escritorio; sin él, la barra inferior del móvil. */
const GUEST_LINKS = [
  { href: "/comunidades", label: "Explorar", icon: Compass, match: ["/comunidades", "/c/"], mobile: true },
  { href: "/como-funciona", label: "Cómo funciona", icon: CircleHelp, match: ["/como-funciona"], mobile: true },
  { href: "/entrar", label: "Entrar", icon: LogIn, match: ["/entrar"], mobile: true },
];

export function NavLinks({ pathname = "", rail = false }: { pathname?: string; rail?: boolean }) {
  const { ready, meId } = useDb();
  const links = ready && !meId ? GUEST_LINKS : LINKS;
  return (
    <ul className={rail ? "space-y-1" : "flex"}>
      {links.filter((l) => rail || l.mobile).map(({ href, label, icon: Icon, match }) => {
        const active = match.some((m) => pathname.startsWith(m));
        return (
          <li key={href} className={rail ? "" : "flex-1"}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              aria-label={label}
              className={
                rail
                  ? `flex items-center gap-4 rounded-full p-3 text-[17px] hover:bg-subtle xl:pr-6 ${active ? "font-semibold" : "text-ink/80"}`
                  : `flex justify-center rounded-lg py-3 ${active ? "text-ink" : "text-muted"}`
              }
            >
              <span className="relative">
                <Icon className="size-6 shrink-0" strokeWidth={active ? 2.5 : 1.75} />
                {href === "/notificaciones" && <UnreadDot pathname={pathname} />}
              </span>
              {rail && <span className="hidden xl:inline">{label}</span>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function ActiveNav({ rail }: { rail?: boolean }) {
  return <NavLinks pathname={usePathname()} rail={rail} />;
}

export function RailAccount() {
  const db = useDb();
  const admin = useIsAdmin();
  const me = db.users.find((u) => u.id === db.meId);
  if (!db.ready) return null;

  return (
    <div className="mt-auto space-y-2">
      {admin && (
        <Link href="/admin" className="flex items-center gap-4 rounded-full p-3 text-sm text-muted hover:bg-subtle">
          <Shield className="size-6 shrink-0" strokeWidth={1.75} />
          <span className="hidden xl:inline">Administración</span>
        </Link>
      )}
      {me ? (
        <Link href="/perfil" className="flex items-center gap-3 rounded-full p-2 hover:bg-subtle">
          <Avatar name={me.name} />
          <span className="hidden min-w-0 xl:block">
            <span className="block truncate text-sm font-semibold">{me.name}</span>
            <span className="block truncate text-xs text-muted">@{me.handle}</span>
          </span>
        </Link>
      ) : (
        <Link href="/registro" className="btn btn-primary hidden w-full rounded-full xl:flex">Crear cuenta</Link>
      )}
    </div>
  );
}

export function RailLogo() {
  return (
    <div className="p-3">
      <Logo compact />
    </div>
  );
}

export function Account() {
  const db = useDb();
  const admin = useIsAdmin();
  const me = db.users.find((u) => u.id === db.meId);
  if (!db.ready) return <span className="block h-9 w-24" />;
  return me ? (
    <div className="flex items-center gap-2">
      {admin && <Link href="/admin" className="btn border-transparent">Admin</Link>}
      <Link href="/perfil" aria-label="Tu perfil"><Avatar name={me.name} className="size-9 text-xs" /></Link>
    </div>
  ) : (
    <div className="flex gap-2">
      <Link href="/entrar" className="btn border-transparent">Entrar</Link>
      <Link href="/registro" className="btn">Crear cuenta</Link>
    </div>
  );
}
