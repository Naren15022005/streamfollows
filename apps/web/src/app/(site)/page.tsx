import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { PlatformTag } from "@/components/ui";
import { PLATFORMS, type Platform } from "@/lib/types";

// Ejemplo ilustrativo de una ronda; no son datos reales.
const ROUND: { name: string; platform: Platform; title: string; done: boolean }[] = [
  { name: "Mara", platform: "twitch", title: "Primer directo tocando piano", done: true },
  { name: "Iván", platform: "youtube", title: "Reparé una consola de 1998", done: true },
  { name: "Sol", platform: "spotify", title: "Mi sencillo «Marea baja»", done: true },
  { name: "Tú", platform: "kick", title: "Dibujando en vivo", done: false },
];

const STEPS = [
  ["Mira", "Entra a la ronda de tu comunidad y abre lo que comparten los demás."],
  ["Comenta", "Deja algo útil. Es el requisito para publicar lo tuyo."],
  ["Comparte", "Publica tu enlace y recibe la visita de gente que hace lo mismo que tú."],
];

export default function Home() {
  return (
    <>
      <section className="grid items-center gap-16 py-16 lg:grid-cols-[1.15fr_1fr] lg:py-28">
        <div>
          <p className="text-sm font-medium text-accent">Red social para gamers y creadores</p>
          <h1 className="mt-4 text-balance text-[2.75rem] font-semibold leading-[1.02] tracking-[-0.035em] sm:text-7xl">
            Que nadie transmita a una sala vacía.
          </h1>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-muted">
            Encuentra con quién jugar y quién te vea. Grupos, chat y rondas de apoyo entre creadores, sin bots.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link href="/registro" className="btn btn-primary h-12 px-6 text-base">Crear cuenta</Link>
            <Link href="/comunidades" className="group inline-flex items-center gap-1.5 text-sm font-medium">
              Ver comunidades <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>

        <figure aria-label="Ejemplo de una ronda de apoyo">
          <figcaption className="flex items-baseline justify-between text-sm">
            <span className="font-semibold">Ronda de esta noche</span>
            <span className="text-muted">3 de 4</span>
          </figcaption>
          <div aria-hidden className="mt-3 h-0.5 bg-line">
            <div className="round-bar h-full w-3/4 bg-ink" />
          </div>
          <ul className="mt-2">
            {ROUND.map((r, i) => (
              <li key={r.name} className="flex items-center gap-4 py-4">
                <span
                  aria-hidden
                  className={`grid size-11 shrink-0 place-items-center rounded-full text-sm font-semibold ${r.done ? "bg-subtle text-ink" : "bg-ink text-white"}`}
                >
                  {r.name[0]}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    {r.name} <PlatformTag platform={r.platform} />
                  </span>
                  <span className="block truncate text-sm text-muted">{r.title}</span>
                </span>
                {r.done ? (
                  <span className="round-check inline-flex items-center gap-1 text-sm text-ok" style={{ animationDelay: `${0.3 + i * 0.35}s` }}>
                    <Check className="size-4" /> Apoyado
                  </span>
                ) : (
                  <span className="text-sm font-medium text-accent">Tu turno</span>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted">Ejemplo ilustrativo.</p>
        </figure>
      </section>

      <p className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 py-6">
        {(Object.keys(PLATFORMS) as Platform[]).map((p) => <PlatformTag key={p} platform={p} />)}
      </p>

      <section className="grid gap-10 pt-16 sm:grid-cols-3">
        {[
          ["Buscar grupo", "Publica a qué juegas y cuántos lugares faltan. Aceptas a quien quieras."],
          ["Jugadores afines", "Coincidencias por juegos, región y horario."],
          ["Comunidades con chat", "Muro, chat en vivo y notificaciones en un solo lugar."],
        ].map(([title, text]) => (
          <div key={title}>
            <h2 className="text-lg font-semibold">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
          </div>
        ))}
      </section>

      <section className="py-20 lg:py-28">
        <h2 className="max-w-lg text-balance text-3xl font-semibold tracking-tight">El apoyo se da antes de pedirse.</h2>
        <ol className="mt-12 grid gap-10 sm:grid-cols-3">
          {STEPS.map(([title, text], i) => (
            <li key={title}>
              <span className="text-sm tabular-nums text-muted">0{i + 1}</span>
              <h3 className="mt-3 text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
