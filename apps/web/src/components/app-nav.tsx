"use client";

import Link from "@/components/link";
import { usePathname } from "next/navigation";
import { useIsAdmin } from "@/lib/admin";
import { refreshFeed } from "@/lib/feed";
import { GUEST_NAV, isActive, MEMBER_NAV } from "@/lib/nav";
import { useSignedIn } from "@/lib/session";
import { useDb } from "@/lib/store";
import { UserAvatar } from "./media";
import { AccountMenu, HeaderMenu } from "./header-menu";
import { useRailCollapsed } from "./rail-toggle";
import { SidePanels } from "./side-panels";
import { UnreadDmDot } from "./unread-dm-dot";
import { UnreadDot } from "./unread-dot";

export function NavLinks({ pathname = "", rail = false }: { pathname?: string; rail?: boolean }) {
  const signedIn = useSignedIn();
  const db = useDb();
  const me = db.users.find((u) => u.id === db.meId);
  // El nombre emergente solo ayuda cuando el menú muestra iconos sin texto.
  const closed = useRailCollapsed();
  if (signedIn === null) return <div aria-hidden className={rail ? "h-96" : "h-14"} />;
  const links = signedIn ? MEMBER_NAV : GUEST_NAV;
  return (
    <ul className={rail ? "space-y-1 [@media(max-height:820px)]:space-y-0" : "flex"}>
      {links.filter((l) => (rail ? l.rail !== false : l.mobile)).map((item) => {
        const { href, label, icon: Icon } = item;
        const active = isActive(item, pathname);
        return (
          <li key={href} className={rail ? "" : "flex-1"}>
            <Link
              href={href}
              // En la barra inferior de quien tiene sesión van solo los iconos.
              aria-label={(rail && closed) || (!rail && signedIn) ? label : undefined}
              title={(rail && closed) || (!rail && signedIn) ? label : undefined}
              aria-current={active ? "page" : undefined}
              // Tocar «Social» estando en el muro trae otra mezcla.
              onClick={href === "/inicio" && pathname === "/inicio" ? refreshFeed : undefined}
              className={
                rail
                  ? `flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1 text-center hover:bg-bg xl:flex-row xl:justify-start xl:gap-4 xl:rounded-full xl:px-3 xl:py-2.5 xl:pr-6 [@media(max-height:820px)]:min-h-10 [@media(max-height:820px)]:py-0.5 [@media(max-height:820px)]:xl:py-2 ${active ? "font-semibold" : "text-ink/80"}`
                  : `flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-lg py-2 ${active ? "font-semibold text-ink" : "text-muted"}`
              }
            >
              <span className="relative">
                {/* En la barra inferior, Perfil muestra la foto de la persona. */}
                {!rail && href === "/perfil" && me ? (
                  <UserAvatar userId={me.id} name={me.name} className={`size-7 text-[11px] ring-2 ${active ? "ring-ink" : "ring-transparent"}`} />
                ) : (
                  <Icon className={`size-6 shrink-0 ${rail ? "[@media(max-height:820px)]:size-5" : ""}`} strokeWidth={active ? 2.5 : 1.75} />
                )}
                {href === "/notificaciones" && <UnreadDot pathname={pathname} />}
                {href === "/mensajes" && <UnreadDmDot />}
              </span>
              {(rail || !signedIn) && <span className={rail ? "app-label text-[12px] leading-tight xl:text-[16px]" : "text-[12px] leading-tight"}>{label}</span>}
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

/** Pie del menú lateral. */
export function RailFooter() {
  return (
    <p className="app-label mt-auto hidden gap-4 px-5 py-2 text-xs text-muted xl:flex">
      <Link href="/como-funciona" className="hover:underline">Cómo funciona</Link>
      <Link href="/privacidad" className="hover:underline">Privacidad</Link>
    </p>
  );
}

export function Account() {
  const db = useDb();
  const admin = useIsAdmin();
  const pathname = usePathname();
  const inProfile = pathname.startsWith("/perfil");
  const me = db.users.find((u) => u.id === db.meId);
  if (!db.ready) return <span className="block h-9 w-24" />;
  return me ? (
    <div className="flex items-center gap-2">
      {admin && <Link href="/admin" className="btn border-transparent">Admin</Link>}
      <HeaderMenu />
      {/* En móvil, Mensajes y Avisos están en la barra de abajo. */}
      <SidePanels pathname={pathname} />
      {/* En móvil, el perfil se abre desde la barra inferior. */}
      <div className="hidden md:block"><AccountMenu id={me.id} name={me.name} active={inProfile} /></div>
    </div>
  ) : (
    <div className="flex gap-2">
      <Link href="/entrar" className="btn border-transparent">Entrar</Link>
      <Link href="/registro" className="btn">Crear cuenta</Link>
    </div>
  );
}
