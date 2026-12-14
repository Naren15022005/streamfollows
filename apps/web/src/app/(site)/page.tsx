import Link from "next/link";
import { PlatformTag } from "@/components/ui";
import { PLATFORMS, type Platform } from "@/lib/types";

const FEATURES = [
  { title: "Comunidades", text: "Grupos por temática, con reglas claras y moderación visible." },
  { title: "Rondas de apoyo", text: "Cada quien comparte su enlace y marca a quién ya apoyó." },
  { title: "Personas reales", text: "Sin bots, sin puntos canjeables y sin venta de seguidores." },
];

export default function Home() {
  return (
    <>
      <section className="py-20 text-center sm:py-28">
        <h1 className="mx-auto max-w-2xl text-balance text-4xl font-semibold tracking-tight sm:text-6xl">
          Creadores que se apoyan de verdad
        </h1>
        <p className="mx-auto mt-5 max-w-lg text-balance text-lg text-muted">
          Comparte tu contenido en comunidades donde primero se mira, se comenta y después se pide.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/registro" className="btn btn-primary">Crear cuenta</Link>
          <Link href="/como-funciona" className="btn">Cómo funciona</Link>
        </div>
        <div className="mt-12 flex flex-wrap justify-center gap-x-6 gap-y-2">
          {(Object.keys(PLATFORMS) as Platform[]).map((p) => <PlatformTag key={p} platform={p} />)}
        </div>
      </section>
      <section className="grid border-t border-line sm:grid-cols-3 sm:divide-x sm:divide-line">
        {FEATURES.map((f) => (
          <div key={f.title} className="py-10 sm:px-8 sm:first:pl-0 sm:last:pr-0">
            <h2 className="font-semibold">{f.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{f.text}</p>
          </div>
        ))}
      </section>
    </>
  );
}
