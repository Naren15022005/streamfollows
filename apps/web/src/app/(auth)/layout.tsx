import { HeroDemo } from "@/components/hero-demo";
import Link from "@/components/link";

/** Portada, entrada y registro comparten la demostración; solo cambia el formulario. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-screen grid-cols-1 gap-3 p-3 sm:gap-4 sm:p-4 lg:h-screen lg:min-h-[40rem] lg:grid-cols-[minmax(0,1.75fr)_minmax(23rem,1fr)]">
      {/* La demostración acompaña solo en escritorio; en móvil es la introducción de la portada */}
      <div className="hidden min-h-0 min-w-0 lg:block">
        <HeroDemo />
      </div>

      <div className="flex min-h-0 flex-col overflow-y-auto px-4 py-4 sm:px-8">
        <div className="m-auto w-full max-w-sm">{children}</div>
        <p className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-1 text-xs text-muted">
          <Link href="/comunidades" className="hover:text-ink">Explorar comunidades</Link>
          <Link href="/como-funciona" className="hover:text-ink">Cómo funciona</Link>
          <Link href="/privacidad" className="hover:text-ink">Privacidad</Link>
        </p>
      </div>
    </main>
  );
}
