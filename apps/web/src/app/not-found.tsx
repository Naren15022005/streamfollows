import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <p className="text-sm font-medium text-muted">404</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Esta página no existe</h1>
        <Link href="/" className="btn mt-6">Volver al inicio</Link>
      </div>
    </main>
  );
}
