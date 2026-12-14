import Link from "next/link";
import { HeartHandshake, MessagesSquare, ShieldCheck } from "lucide-react";
import { PlatformTag } from "@/components/platform";
import { PLATFORMS, type Platform } from "@/lib/types";

const STEPS = [
  { icon: MessagesSquare, title: "Únete a tu gente", text: "Comunidades por temas, con reglas claras y moderación visible." },
  { icon: HeartHandshake, title: "Apoya y te apoyan", text: "Comenta primero, comparte tu enlace y entra en la ronda de apoyo." },
  { icon: ShieldCheck, title: "Personas, no números", text: "Sin bots, sin puntos canjeables y sin venta de seguidores." },
];

export default function Home() {
  return (
    <>
      <section className="py-10 sm:py-20">
        <h1 className="max-w-3xl font-display text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-7xl">
          Nadie debería emitir para <span className="text-brand">cero personas</span>.
        </h1>
        <p className="mt-6 max-w-xl text-lg text-muted">
          Stream Follows reúne a creadores que se ven, se comentan y se apoyan de verdad.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/entrar" className="btn btn-primary">Probar el demo</Link>
          <Link href="/comunidades" className="btn">Ver comunidades</Link>
        </div>
        <div className="mt-10 flex flex-wrap gap-2">
          {(Object.keys(PLATFORMS) as Platform[]).map((p) => (
            <PlatformTag key={p} platform={p} />
          ))}
        </div>
      </section>
      <section className="grid gap-4 sm:grid-cols-3">
        {STEPS.map(({ icon: Icon, title, text }) => (
          <div key={title} className="card">
            <Icon className="size-6 text-brand" />
            <h2 className="mt-4 font-display text-xl font-bold">{title}</h2>
            <p className="mt-2 text-sm text-muted">{text}</p>
          </div>
        ))}
      </section>
    </>
  );
}
