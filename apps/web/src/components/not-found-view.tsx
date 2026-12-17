import Link from "@/components/link";
import { SiteHeader } from "./site-header";

export function NotFoundView() {
  return (
    <>
      <SiteHeader />
      <main className="px-4 py-24 text-center">
        <p className="text-sm font-medium text-muted">404</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Esta página no existe</h1>
        <div className="mt-6 flex justify-center gap-3">
          <Link href="/" className="btn btn-primary">Ir al inicio</Link>
          <Link href="/comunidades" className="btn">Ver comunidades</Link>
        </div>
      </main>
    </>
  );
}
