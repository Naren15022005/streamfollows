"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Settings, User, Users } from "lucide-react";
import { useIsAdmin } from "@/lib/admin";
import { useDb } from "@/lib/store";

const LINKS = [
  { href: "/inicio", label: "Inicio", icon: Home, match: ["/inicio", "/p/"] },
  { href: "/comunidades", label: "Comunidades", icon: Users, match: ["/comunidades", "/c/"] },
  { href: "/perfil", label: "Perfil", icon: User, match: ["/perfil", "/u/"] },
  { href: "/ajustes", label: "Ajustes", icon: Settings, match: ["/ajustes"] },
];

export function NavLinks({ pathname = "" }: { pathname?: string }) {
  return (
    <ul className="flex gap-1 lg:flex-col">
      {LINKS.map(({ href, label, icon: Icon, match }) => {
        const active = match.some((m) => pathname.startsWith(m));
        return (
          <li key={href} className="flex-1 lg:flex-none">
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-1 rounded-lg px-3 py-2 text-xs lg:flex-row lg:gap-3 lg:text-sm ${
                active ? "bg-subtle font-medium text-ink" : "text-muted hover:bg-subtle hover:text-ink"
              }`}
            >
              <Icon className="size-4" /> {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function ActiveNav() {
  return <NavLinks pathname={usePathname()} />;
}

export function MyCommunities() {
  const db = useDb();
  const mine = db.communities.filter((c) => db.meId && c.memberIds.includes(db.meId));
  if (!mine.length) return null;
  return (
    <div className="mt-8">
      <p className="px-3 text-xs font-medium text-muted">Tus comunidades</p>
      <ul className="mt-2">
        {mine.map((c) => (
          <li key={c.id}>
            <Link href={`/c/${c.slug}`} className="block truncate rounded-lg px-3 py-1.5 text-sm hover:bg-subtle">{c.name}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Account() {
  const db = useDb();
  const me = db.users.find((u) => u.id === db.meId);
  const admin = useIsAdmin();
  if (!db.ready) return <span className="block h-9 w-24" />;
  return me ? (
    <div className="flex gap-2">
      {admin && <Link href="/admin" className="btn border-transparent">Admin</Link>}
      <Link href="/perfil" className="btn">@{me.handle}</Link>
    </div>
  ) : (
    <div className="flex gap-2">
      <Link href="/entrar" className="btn border-transparent">Entrar</Link>
      <Link href="/registro" className="btn btn-primary">Crear cuenta</Link>
    </div>
  );
}
