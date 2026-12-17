import { BackButton } from "@/components/back-button";
import { SiteFooter } from "@/components/site-footer";

/** Página de lectura: sin cabecera del sitio, solo la vuelta atrás. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <div className="mx-auto w-full max-w-6xl px-4 pt-4">
        <BackButton />
      </div>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4">{children}</main>
      <SiteFooter />
    </div>
  );
}
