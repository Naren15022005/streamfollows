import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacidad" };

export default function Privacy() {
  return (
    <div className="mx-auto max-w-xl space-y-4 py-16 text-sm leading-relaxed text-muted">
      <h1 className="text-3xl font-semibold tracking-tight text-ink">Privacidad del demo</h1>
      <p>Esta versión de demostración no pide correo ni contraseña.</p>
      <p>El nombre y todo lo que escribas se guardan únicamente en el almacenamiento de tu navegador. No se envían a ningún servidor de Stream Follows.</p>
      <p>Puedes borrarlo en cualquier momento desde Ajustes, con «Restablecer demo».</p>
      <p>La versión final tendrá su propia política antes de abrir registros.</p>
    </div>
  );
}
