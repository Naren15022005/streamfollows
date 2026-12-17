"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight, Clapperboard, Compass, Cpu, Gamepad2, GraduationCap, Mic, Music, Palette, PenTool, Radio, Sparkles } from "lucide-react";
import { TAGS, type Tag } from "@/lib/types";

const ICONS: Record<Tag, typeof Compass> = {
  creator: Sparkles,
  video: Clapperboard,
  music: Music,
  live: Radio,
  art: Palette,
  podcast: Mic,
  design: PenTool,
  tech: Cpu,
  education: GraduationCap,
  gamer: Gamepad2,
};

/** Temas como pestañas con icono. `null` es «Todo»; solo se muestran los que tienen comunidades. */
export function TopicTabs({ topics, value, onChange }: { topics: Tag[]; value: Tag | null; onChange: (topic: Tag | null) => void }) {
  const row = useRef<HTMLDivElement>(null);
  const scroll = (dir: number) => row.current?.scrollBy({ left: dir * 260, behavior: "smooth" });
  const arrow = "hidden size-9 shrink-0 place-items-center rounded-full bg-bg text-muted hover:text-ink";
  // Las flechas solo aparecen si los temas no caben.
  const measure = (el: HTMLDivElement | null) => {
    row.current = el;
    if (!el) return;
    const update = () => el.parentElement?.toggleAttribute("data-overflow", el.scrollWidth > el.clientWidth + 1);
    const observer = new ResizeObserver(update);
    observer.observe(el);
    update();
    return () => observer.disconnect();
  };

  return (
    <div className="group/tabs -mb-px flex min-w-0 flex-1 items-center gap-2">
      <button type="button" aria-label="Temas anteriores" className={`${arrow} group-data-overflow/tabs:sm:grid`} onClick={() => scroll(-1)}><ChevronLeft className="size-5" /></button>
      <div ref={measure} role="group" aria-label="Temas" className="flex min-w-0 flex-1 gap-6 overflow-x-auto px-1 [scrollbar-width:none]">
        {[null, ...topics].map((t) => {
          const Icon = t ? ICONS[t] : Compass;
          const active = value === t;
          return (
            <button
              key={t ?? "all"}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(t)}
              className={`relative flex min-w-12 shrink-0 flex-col items-center gap-1.5 whitespace-nowrap pb-3.5 pt-3 text-xs transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:rounded-t-full after:bg-ink after:transition-transform ${active ? "font-semibold text-ink" : "font-medium text-muted after:scale-x-0 hover:text-ink"}`}
            >
              <Icon aria-hidden className="size-6" strokeWidth={active ? 2.25 : 1.6} />
              {t ? TAGS[t] : "Todo"}
            </button>
          );
        })}
      </div>
      <button type="button" aria-label="Más temas" className={`${arrow} group-data-overflow/tabs:sm:grid`} onClick={() => scroll(1)}><ChevronRight className="size-5" /></button>
    </div>
  );
}
