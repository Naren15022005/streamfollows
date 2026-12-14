import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4">{children}</main>
      <footer>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-6 text-sm text-muted">
          <span>Versión demo</span>
          <Link href="/como-funciona" className="hover:text-ink sm:ml-auto">Cómo funciona</Link>
          <Link href="/privacidad" className="hover:text-ink">Privacidad</Link>
        </div>
      </footer>
    </div>
  );
}
