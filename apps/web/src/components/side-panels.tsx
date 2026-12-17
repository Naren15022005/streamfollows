"use client";

import { Bell, MessageCircle } from "lucide-react";
import { useState, type ReactNode } from "react";
import Link from "@/components/link";
import { useDb } from "@/lib/store";
import { ActivityList } from "./activity-list";
import { Inbox } from "./messages";
import { NotificationList } from "./notification-list";
import { UnreadDmDot } from "./unread-dm-dot";
import { UnreadDot } from "./unread-dot";

/** Panel que sale por la derecha bajo la cabecera. `popover` cierra al tocar fuera o con Esc; el contenido solo existe mientras está abierto. */
function Panel({ id, label, icon, badge, title, footer, children }: {
  id: string;
  label: string;
  icon: ReactNode;
  badge: ReactNode;
  title: ReactNode;
  footer: { href: string; text: string };
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-label={label} popoverTarget={id} aria-expanded={open} className={`hidden size-11 cursor-pointer place-items-center rounded-full hover:bg-bg md:grid ${open ? "bg-bg" : ""}`}>
        <span className="relative">
          {icon}
          {badge}
        </span>
      </button>
      <aside
        id={id}
        popover="auto"
        aria-label={label}
        onToggle={(e) => setOpen((e.nativeEvent as ToggleEvent).newState === "open")}
        // Al abrir cualquier enlace del panel, se cierra.
        onClick={(e) => (e.target as HTMLElement).closest("a") && e.currentTarget.hidePopover()}
        className="fixed inset-auto bottom-0 right-0 top-14 m-0 hidden h-[calc(100dvh-3.5rem)] w-96 max-w-full flex-col overflow-hidden border-l border-ink/10 bg-bg p-0 text-ink shadow-xl open:flex"
      >
        <div className="shrink-0 border-b border-ink/10 px-4">{title}</div>
        <div className="min-h-0 flex-1 overflow-y-auto">{open && children}</div>
        <Link href={footer.href} className="shrink-0 border-t border-ink/10 py-3 text-center text-sm font-medium hover:bg-subtle">{footer.text}</Link>
      </aside>
    </>
  );
}

function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: [T, string][] }) {
  return (
    <div role="group" aria-label="Secciones" className="flex gap-6">
      {items.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)} className={`-mb-px border-b-2 py-3.5 text-sm ${value === key ? "border-ink font-semibold" : "border-transparent text-muted hover:text-ink"}`}>
          {text}
        </button>
      ))}
    </div>
  );
}

/** Mensajes y Avisos de la cabecera: cada uno abre su panel derecho. */
export function SidePanels({ pathname }: { pathname: string }) {
  const db = useDb();
  const me = db.users.find((u) => u.id === db.meId);
  const [tab, setTab] = useState<"avisos" | "actividad">("avisos");
  if (!me) return null;
  return (
    <>
      <Panel
        id="panel-mensajes"
        label="Mensajes"
        icon={<MessageCircle aria-hidden className="size-6" strokeWidth={1.75} />}
        badge={<UnreadDmDot />}
        title={<h2 className="py-3.5 text-sm font-semibold">Mensajes</h2>}
        footer={{ href: "/mensajes", text: "Ver todos los mensajes" }}
      >
        <Inbox me={me} bare />
      </Panel>
      <Panel
        id="panel-avisos"
        label="Avisos"
        icon={<Bell aria-hidden className="size-6" strokeWidth={1.75} />}
        badge={<UnreadDot pathname={pathname} />}
        title={<Tabs value={tab} onChange={setTab} items={[["avisos", "Avisos"], ["actividad", "Mi actividad"]]} />}
        footer={tab === "avisos" ? { href: "/notificaciones", text: "Ver todos los avisos" } : { href: "/actividad", text: "Ver toda mi actividad" }}
      >
        {tab === "avisos" ? <NotificationList me={me.id} bare /> : <ActivityList bare />}
      </Panel>
    </>
  );
}
