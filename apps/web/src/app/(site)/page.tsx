import Link from "next/link";
import { Check } from "lucide-react";
import { PlatformTag } from "@/components/ui";
import { PLATFORMS, type Platform } from "@/lib/types";

const Person = ({ initial, tone }: { initial: string; tone: number }) => (
  <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold" style={{ background: `hsl(${tone} 70% 92%)`, color: `hsl(${tone} 55% 30%)` }}>
    {initial}
  </span>
);

// Escenas ilustrativas del producto; no son datos reales.
function Scene({ label, title, children }: { label: string; title: string; children: React.ReactNode }) {
  return (
    <div className="py-10 md:px-10 md:first:pl-0 md:last:pr-0">
      <p className="text-xs font-medium uppercase tracking-widest text-muted">{label}</p>
      <h2 className="mt-2 text-lg font-semibold tracking-tight">{title}</h2>
      <div className="mt-6 space-y-4 text-sm">{children}</div>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <section className="mx-auto max-w-3xl pb-16 pt-20 text-center sm:pb-20 sm:pt-28">
        <h1 className="text-balance text-5xl font-semibold leading-[1.02] tracking-[-0.04em] sm:text-7xl">
          Que nadie juegue ni transmita <span className="text-accent">en solitario</span>.
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-balance text-lg leading-relaxed text-muted">
          Arma partida, encuentra tu comunidad y haz crecer tu canal con personas reales.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link href="/registro" className="btn btn-primary h-12 rounded-full px-7 text-base">Crear cuenta</Link>
          <Link href="/comunidades" className="btn h-12 rounded-full px-7 text-base">Explorar</Link>
        </div>
        <p className="mt-10 flex flex-wrap justify-center gap-x-6 gap-y-2">
          {(Object.keys(PLATFORMS) as Platform[]).map((p) => <PlatformTag key={p} platform={p} />)}
        </p>
      </section>

      <section aria-label="Ejemplos" className="grid divide-y divide-line border-t border-line md:grid-cols-3 md:divide-x md:divide-y-0">
        <Scene label="Buscar grupo" title="Te falta uno para la partida">
          <div className="flex gap-3">
            <Person initial="M" tone={210} />
            <div>
              <p><b>Mara</b> <span className="text-muted">· Valorant · PC</span></p>
              <p>Ranked esta noche, con micro</p>
              <p className="mt-2 flex items-center gap-1.5">
                {[1, 1, 1, 0].map((taken, i) => <span key={i} aria-hidden className={`h-1.5 w-7 rounded-full ${taken ? "bg-ink" : "bg-line"}`} />)}
                <span className="ml-1 text-xs text-muted">queda 1 lugar</span>
              </p>
            </div>
          </div>
        </Scene>

        <Scene label="Ronda de apoyo" title="Hoy por ti, mañana por mí">
          {[["Iván", "Reparé una consola de 1998", 20], ["Sol", "Mi sencillo «Marea baja»", 140]].map(([name, title, tone]) => (
            <div key={name} className="flex items-center gap-3">
              <Person initial={String(name)[0]} tone={Number(tone)} />
              <p className="min-w-0 flex-1"><b>{name}</b><span className="block truncate text-muted">{title}</span></p>
              <span className="inline-flex items-center gap-1 text-ok"><Check className="size-4" /> Apoyado</span>
            </div>
          ))}
        </Scene>

        <Scene label="Chat" title="Tu gente, en vivo">
          {[["Leo", "¿Quién entra hoy?", 280], ["Ana", "Yo, en 10 minutos", 330]].map(([name, text, tone]) => (
            <div key={name} className="flex gap-3">
              <Person initial={String(name)[0]} tone={Number(tone)} />
              <p><b>{name}</b><span className="block text-muted">{text}</span></p>
            </div>
          ))}
        </Scene>
      </section>
    </>
  );
}
