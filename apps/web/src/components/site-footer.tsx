import Link from "@/components/link";

export function SiteFooter() {
  return (
    <footer>
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-6 text-sm text-muted">
        <Link href="/como-funciona" className="hover:text-ink sm:ml-auto">Cómo funciona</Link>
        <Link href="/privacidad" className="hover:text-ink">Privacidad</Link>
      </div>
    </footer>
  );
}
