import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacidad" };

export default function Privacy() {
  return (
    <div className="mx-auto max-w-xl space-y-4 py-16 text-sm leading-relaxed text-muted">
      <h1 className="text-3xl font-semibold tracking-tight text-ink">Privacidad del demo</h1>
      <p>Para crear tu cuenta pedimos nombre, usuario, correo y contraseña.</p>
      <p>Los datos se guardan en Supabase, nuestro proveedor de base de datos y autenticación. La contraseña se almacena cifrada de forma irreversible.</p>
      <p>Tu nombre, usuario, comunidades, publicaciones, apoyos y comentarios son visibles para cualquiera que visite el sitio. Tu correo no se muestra.</p>
      <p>Es una versión de demostración: los datos pueden borrarse sin aviso. No publiques información sensible.</p>
    </div>
  );
}
