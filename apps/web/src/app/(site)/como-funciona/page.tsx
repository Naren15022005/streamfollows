import type { Metadata } from "next";
import Link from "@/components/link";

export const metadata: Metadata = { title: "Cómo funciona" };

const STEPS = [
  ["Entra y elige comunidad", "Únete a un grupo afín o crea el tuyo."],
  ["Comenta primero", "Antes de publicar, deja un comentario útil en el trabajo de otra persona."],
  ["Comparte tu enlace", "Publica un video, directo, canción o publicación de cualquiera de tus redes. Hasta dos al día."],
  ["Completa la ronda", "Mira lo que comparten los demás y marca «Apoyar». Nadie verifica ni compra nada."],
];

export default function HowItWorks() {
  return (
    <div className="mx-auto max-w-xl py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Cómo funciona</h1>
      <ol className="mt-10 space-y-8">
        {STEPS.map(([title, text], i) => (
          <li key={title} className="flex gap-4">
            <span className="grid size-7 shrink-0 place-items-center rounded-full border border-line text-sm font-medium">{i + 1}</span>
            <div>
              <h2 className="font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-muted">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <h2 className="mt-14 text-xl font-semibold tracking-tight">Puntos</h2>
      <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted">
        <li>Ganas 0,001 puntos al apoyar a alguien o al seguirlo.</li>
        <li>Cuenta una vez por persona y por acción cada 30 días, hasta 20 veces al día.</li>
        <li>Si quitas el apoyo o dejas de seguir, el punto se devuelve.</li>
        <li>Con 0,050 puntos puedes impulsar una publicación tuya durante 24 horas.</li>
      </ul>
      <h2 className="mt-14 text-xl font-semibold tracking-tight">Si además juegas</h2>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        En Gaming puedes completar tu perfil con tus juegos y horarios, ver jugadores compatibles y armar grupos. Es opcional.
      </p>
      <h2 className="mt-14 text-xl font-semibold tracking-tight">Glosario</h2>
      <dl className="mt-4 space-y-3 text-sm">
        {[
          ["Comunidad", "Grupo con sus reglas, chat y publicaciones."],
          ["Vitrina", "Las publicaciones de una comunidad, cada una con un enlace propio."],
          ["Ronda de apoyo", "Lo que te falta por ver y apoyar de los demás en una comunidad."],
          ["Apoyar", "Marca con la que declaras que viste y apoyaste. No se verifica en la plataforma externa."],
          ["Grupos de juego", "Aviso temporal para completar una partida."],
        ].map(([term, text]) => (
          <div key={term}>
            <dt className="font-medium">{term}</dt>
            <dd className="text-muted">{text}</dd>
          </div>
        ))}
      </dl>
      <Link href="/registro" className="btn btn-primary mt-10">Empezar</Link>
    </div>
  );
}
