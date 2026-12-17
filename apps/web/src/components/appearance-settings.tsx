"use client";

import { Check } from "lucide-react";
import { setPref, THEMES, usePrefs } from "@/lib/theme";

const GROUPS = [
  ["pastel", "Pasteles"],
  ["gris", "Grises"],
  ["oscuro", "Oscuros"],
] as const;

function Row({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium">{title}</p>
        {hint && <p className="text-sm text-muted">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function Segmented<T extends string>({ label, value, onChange, items }: { label: string; value: T; onChange: (v: T) => void; items: [T, string][] }) {
  return (
    <div role="group" aria-label={label} className="flex rounded-full bg-subtle p-1">
      {items.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)} className={`min-h-9 rounded-full px-4 text-sm ${value === key ? "bg-bg font-semibold shadow-sm" : "text-muted hover:text-ink"}`}>
          {text}
        </button>
      ))}
    </div>
  );
}

/** Ajustes globales del sistema: tema de color, idioma y accesibilidad. Se guardan en este navegador. */
export function AppearanceSettings() {
  const prefs = usePrefs();

  return (
    <>
      <section className="card p-4">
        <h2 className="text-sm font-semibold">Tema</h2>
        <p className="mt-1 text-sm text-muted">Elige los colores de la aplicación. Se guarda en este navegador.</p>

        <button
          type="button"
          aria-pressed={prefs.theme === "auto"}
          onClick={() => setPref("theme", "auto")}
          className={`mt-4 flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm ${prefs.theme === "auto" ? "border-ink" : "border-ink/10 hover:bg-subtle"}`}
        >
          <span>
            <span className="block font-medium">Automático</span>
            <span className="block text-muted">Claro u oscuro según tu dispositivo</span>
          </span>
          {prefs.theme === "auto" && <Check aria-hidden className="size-5" />}
        </button>

        {GROUPS.map(([group, title]) => (
          <div key={group} className="mt-5">
            <h3 className="mb-2 text-xs font-semibold text-muted">{title}</h3>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {THEMES.filter((t) => t.group === group).map((t) => {
                const on = prefs.theme === t.id;
                const [canvas, bg, accent, ink] = t.swatch;
                return (
                  <li key={t.id}>
                    <button type="button" aria-pressed={on} onClick={() => setPref("theme", t.id)} className={`block w-full overflow-hidden rounded-xl border text-left ${on ? "border-ink ring-1 ring-ink" : "border-ink/10 hover:border-ink/30"}`}>
                      {/* Vista previa: fondo, tarjeta, texto y acento del tema */}
                      <span aria-hidden className="block p-3" style={{ background: canvas }}>
                        <span className="block rounded-lg p-2.5" style={{ background: bg }}>
                          <span className="block h-1.5 w-2/3 rounded-full" style={{ background: ink }} />
                          <span className="mt-1.5 block h-1.5 w-1/2 rounded-full opacity-35" style={{ background: ink }} />
                          <span className="mt-3 block h-4 w-10 rounded-full" style={{ background: accent }} />
                        </span>
                      </span>
                      <span className="flex items-center justify-between px-3 py-2 text-sm font-medium">
                        {t.name}
                        {on && <Check aria-hidden className="size-4" />}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>

      <section className="card divide-y divide-ink/10 px-4 py-1">
        <Row title="Idioma" hint="Por ahora la aplicación solo está en español.">
          <select aria-label="Idioma" className="field w-auto" defaultValue="es">
            <option value="es">Español</option>
            <option value="en" disabled>English (próximamente)</option>
          </select>
        </Row>
        <Row title="Tamaño del texto">
          <Segmented label="Tamaño del texto" value={prefs.text} onChange={(v) => setPref("text", v)} items={[["normal", "Normal"], ["large", "Grande"]]} />
        </Row>
        <Row title="Animaciones" hint="Reduce los movimientos y transiciones.">
          <Segmented label="Animaciones" value={prefs.motion} onChange={(v) => setPref("motion", v)} items={[["system", "Normales"], ["reduced", "Reducidas"]]} />
        </Row>
      </section>
    </>
  );
}
