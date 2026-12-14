import Link from "next/link";
import { Account } from "@/components/app-nav";
import { Logo } from "@/components/logo";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-line">
        <nav className="mx-auto flex h-16 max-w-5xl items-center gap-6 px-4">
          <Logo />
          <Link href="/como-funciona" className="hidden text-sm text-muted hover:text-ink sm:block">Cómo funciona</Link>
          <Link href="/comunidades" className="hidden text-sm text-muted hover:text-ink sm:block">Comunidades</Link>
          <div className="ml-auto"><Account /></div>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4">{children}</main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-6 text-sm text-muted">
          <span>Demo con datos de ejemplo</span>
          <Link href="/como-funciona" className="hover:text-ink sm:ml-auto">Cómo funciona</Link>
          <Link href="/privacidad" className="hover:text-ink">Privacidad</Link>
        </div>
      </footer>
    </div>
  );
}
