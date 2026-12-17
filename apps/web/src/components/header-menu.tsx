"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleHelp, Grip, History, LifeBuoy, LogOut, PenLine, Settings, ShieldCheck, Users, UsersRound } from "lucide-react";
import Link from "@/components/link";
import { actions } from "@/lib/store";
import { UserAvatar } from "./media";

// Atajos y vistas que no están en el menú lateral.
const GROUPS = [
  {
    title: "Crear",
    links: [
      { href: "/publicar", label: "Publicación", icon: PenLine },
      { href: "/comunidades/nueva", label: "Comunidad", icon: UsersRound },
    ],
  },
  // El juego es opcional: un solo enlace, sin destacarlo.
  {
    title: "Más",
    links: [
      // En móvil no hay menú lateral: aquí están Actividad y Ajustes.
      { href: "/actividad", label: "Actividad", icon: History, only: "md:hidden" },
      { href: "/ajustes", label: "Ajustes y cerrar sesión", icon: Settings, only: "md:hidden" },
      { href: "/grupos", label: "Grupos de juego", icon: Users },
    ],
  },
  {
    title: "Ayuda",
    links: [
      { href: "/como-funciona", label: "Cómo funciona", icon: CircleHelp },
      { href: "/soporte", label: "Soporte", icon: LifeBuoy },
      { href: "/privacidad", label: "Privacidad", icon: ShieldCheck },
    ],
  },
];

// Los dos desplegables de la cabecera se colocan igual.
const PANEL = "fixed inset-auto right-[max(0.75rem,calc((100vw-100rem)/2+1.5rem))] top-[3.75rem] m-0 rounded-2xl border border-ink/10 bg-bg p-2 text-ink shadow-lg";

/** Desplegable de atajos de la cabecera. `popover` se cierra solo al tocar fuera o con Esc. */
export function HeaderMenu() {
  const panel = useRef<HTMLDivElement>(null);

  return (
    <>
      <button type="button" aria-label="Menú" popoverTarget="atajos" className="grid size-11 cursor-pointer place-items-center rounded-full hover:bg-bg">
        <Grip aria-hidden className="size-6" strokeWidth={1.75} />
      </button>
      <div ref={panel} id="atajos" popover="auto" className={`${PANEL} max-h-[calc(100dvh-8rem)] w-72 overflow-y-auto`}>
        <nav aria-label="Atajos" className="space-y-2">
          {GROUPS.map((group) => (
            <div key={group.title}>
              <p className="px-3 pb-1 pt-2 text-xs font-semibold text-muted">{group.title}</p>
              <ul>
                {group.links.map(({ href, label, icon: Icon, ...link }) => (
                  <li key={href} className={"only" in link ? link.only : undefined}>
                    <Link href={href} onClick={() => panel.current?.hidePopover()} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium hover:bg-subtle">
                      <Icon aria-hidden className="size-5 shrink-0" strokeWidth={1.75} />
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
    </>
  );
}

/** La foto de la cabecera despliega la cuenta: ver el perfil y cerrar sesión. */
export function AccountMenu({ id, name, active }: { id: string; name: string; active: boolean }) {
  const panel = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const row = "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium hover:bg-subtle";

  return (
    <>
      <button type="button" aria-label="Tu cuenta" popoverTarget="cuenta" className={`cursor-pointer rounded-full p-1 hover:bg-bg ${active ? "bg-bg" : ""}`}>
        <UserAvatar userId={id} name={name} className="size-9 text-xs" />
      </button>
      <div ref={panel} id="cuenta" popover="auto" className={`${PANEL} w-64`}>
        <Link href="/perfil" onClick={() => panel.current?.hidePopover()} className="flex items-center gap-3 rounded-xl p-2 hover:bg-subtle">
          <UserAvatar userId={id} name={name} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{name}</span>
            <span className="block text-xs text-muted">Ver perfil</span>
          </span>
        </Link>
        <div className="mt-2 border-t border-ink/10 pt-2">
          <button
            type="button"
            className={`${row} cursor-pointer`}
            onClick={async () => {
              const err = await actions.signOut();
              setError(err);
              if (!err) router.push("/");
            }}
          >
            <LogOut aria-hidden className="size-5 shrink-0" strokeWidth={1.75} />
            Cerrar sesión
          </button>
          {error && <p role="alert" className="px-3 py-1 text-sm text-danger">{error}</p>}
        </div>
      </div>
    </>
  );
}
