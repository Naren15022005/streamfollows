import type { Metadata } from "next";
import Link from "@/components/link";

export const metadata: Metadata = { title: "Privacidad" };

const SECTIONS: [string, string[]][] = [
  ["Responsable", ["La administración de Stream Follows. Se le contacta desde la página de Soporte."]],
  ["Qué datos tratamos", [
    "Para crear tu cuenta: usuario, correo y contraseña (se almacena cifrada de forma irreversible).",
    "Lo que tú añades: comunidades, publicaciones, comentarios, apoyos, mensajes del chat y directos, seguidores, perfil gamer, grupos, reportes y bloqueos.",
    "La fecha y la versión de este aviso que aceptaste.",
  ]],
  ["Para qué los usamos", ["Para prestar el servicio, proteger a la comunidad de abusos y moderar contenido."]],
  ["Quién puede verlos", [
    "Tu usuario, comunidades, publicaciones, apoyos, comentarios, seguidores, perfil gamer y grupos pueden verlos otras personas.",
    "El chat solo lo ven los miembros de cada comunidad y tus notificaciones solo tú. Tu correo no se muestra.",
    "Los mensajes directos los ven en la app solo las dos personas de la conversación. Se guardan en el servidor y no van cifrados de extremo a extremo.",
    "La administración solo ve desde su panel los mensajes denunciados, junto con hasta 5 anteriores. Esa copia se conserva aunque se borre el mensaje o la cuenta.",
    "Quienes administran la plataforma pueden ver tu correo y la actividad de tu cuenta para moderar y atender abusos.",
  ]],
  ["Imágenes", [
    "Guardamos las fotos de perfil y las imágenes que publiques. Antes de subirlas, tu navegador las redibuja para quitar la ubicación y otros datos de la cámara.",
    "Lo que se retira deja de verse, pero se conserva para revisión.",
    "Está prohibido publicar contenido sexual o imágenes de menores.",
  ]],
  ["Proveedores", [
    "Supabase (base de datos y autenticación) y Vercel (alojamiento web).",
    "Al crear o cambiar tu contraseña, tu navegador consulta Have I Been Pwned para saber si aparece en filtraciones: solo se envían 5 caracteres de su huella, nunca la contraseña.",
  ]],
  ["Errores y soporte", [
    "Si algo falla con la sesión iniciada, registramos el mensaje del error y la página donde ocurrió para corregirlo.",
    "Si escribes a Soporte guardamos tu mensaje y el usuario o correo que indiques.",
  ]],
  ["Actividad que registramos", ["Los enlaces que abres desde la app y cuándo (para permitir apoyar), tus puntos e impulsos, tus «me gusta», las redes que añadas a tu perfil (son públicas), a quién sigues o bloqueas, lo que ocultas, tus reportes y la versión del aviso que aceptaste."]],
  ["Almacenamiento en tu navegador", ["Guardamos la sesión iniciada en el almacenamiento local; se borra al cerrar sesión. No usamos cookies de publicidad ni de seguimiento.", "Las vistas previas de los enlaces cargan su imagen desde la plataforma enlazada (YouTube, Twitch…), que puede ver tu dirección IP."]],
  ["Eliminar tu cuenta", [
    "Puedes hacerlo desde Ajustes y es irreversible. Se eliminan tus publicaciones, comentarios y apoyos.",
    "Tus comunidades pasan a otro miembro, o se eliminan si quedan vacías.",
  ]],
];

export default function Privacy() {
  return (
    <div className="mx-auto max-w-xl py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Aviso de privacidad</h1>
      <p className="mt-2 text-sm text-muted">Versión del 14 de diciembre de 2026.</p>
      {SECTIONS.map(([title, lines]) => (
        <section key={title} className="mt-8">
          <h2 className="font-semibold">{title}</h2>
          {lines.map((line) => <p key={line} className="mt-2 text-sm leading-relaxed text-muted">{line}</p>)}
        </section>
      ))}
      <p className="mt-10"><Link href="/soporte" className="btn rounded-full">Contactar con Soporte</Link></p>
    </div>
  );
}
