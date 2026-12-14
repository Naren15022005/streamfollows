import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Cómo funciona" };

const STEPS = [
  ["Entra y elige comunidad", "Únete a un grupo afín o crea el tuyo."],
  ["Comenta primero", "Antes de publicar, deja un comentario útil en el trabajo de otra persona."],
  ["Comparte tu enlace", "Publica un video, directo o canción. Hasta dos al día."],
  ["Completa la ronda", "Mira lo que comparten los demás y marca «Apoyé». Nadie verifica ni compra nada."],
];

export default function HowItWorks() {
  return (
    <div className="mx-auto max-w-xl py-16">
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
      <h2 className="mt-14 text-xl font-semibold tracking-tight">Para jugar</h2>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        Completa tu perfil gamer con tus juegos y horarios, mira jugadores compatibles, crea o pide entrar a un grupo y conversa en el chat de tus comunidades.
      </p>
      <Link href="/registro" className="btn btn-primary mt-10">Empezar</Link>
    </div>
  );
}
