import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacidad" };

export default function Privacy() {
  return (
    <div className="mx-auto max-w-xl space-y-4 py-16 text-sm leading-relaxed text-muted">
      <h1 className="text-3xl font-semibold tracking-tight text-ink">Privacidad del demo</h1>
      <p>Para crear tu cuenta pedimos nombre, usuario, correo y contraseña.</p>
      <p>Los datos se guardan en Supabase, nuestro proveedor de base de datos y autenticación. La contraseña se almacena cifrada de forma irreversible.</p>
      <p>Tu nombre, usuario, comunidades, publicaciones, apoyos, comentarios, seguidores, perfil gamer y grupos pueden verlos otras personas. El chat solo lo ven los miembros de cada comunidad y tus notificaciones solo tú. Tu correo no se muestra.</p>
      <p>Tu navegador guarda la sesión iniciada en su almacenamiento local; se borra al cerrar sesión. No usamos cookies de publicidad ni de seguimiento.</p>
      <p>Quienes administran la plataforma pueden ver tu correo y la actividad de tu cuenta para moderar y atender abusos.</p>
      <p>Puedes eliminar tu cuenta desde Ajustes. Es irreversible: tus comunidades pasan a otro miembro, o se eliminan si quedan vacías.</p>
      <p>Es una versión de demostración: los datos pueden borrarse sin aviso. No publiques información sensible.</p>
    </div>
  );
}
