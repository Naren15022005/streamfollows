"use client";

import Link from "next/link";
import { useDb } from "@/lib/store";

export function Header() {
  const db = useDb();
  const me = db.users.find((u) => u.id === db.meId);
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-bg/90 backdrop-blur">
      <nav className="mx-auto flex max-w-5xl items-center gap-4 px-4 py-3">
        <Link href="/" className="font-display text-lg font-extrabold tracking-tight">
          stream<span className="text-brand">follows</span>
        </Link>
        <Link href="/comunidades" className="text-sm text-muted hover:text-ink">
          Comunidades
        </Link>
        <div className="ml-auto">
          {me ? (
            <Link href="/perfil" className="btn">@{me.handle}</Link>
          ) : (
            <Link href="/entrar" className="btn btn-primary">Entrar</Link>
          )}
        </div>
      </nav>
    </header>
  );
}
