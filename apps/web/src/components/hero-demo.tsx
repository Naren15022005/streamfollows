"use client";

import { Check, Clapperboard, Gamepad2, Heart, MessageCircle, Mic, Music, Palette, Pause, Play, Radio, UserPlus } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { PlatformTag } from "@/components/ui";

// Demostración en bucle de lo que se hace dentro; personas y cifras son de ejemplo.

const SCENES = ["Elegir tu comunidad", "Compartir lo que creas", "Recibir apoyo", "Ver estadísticas"];
/** Dos manchas de color por escena: el fondo cambia con lo que se muestra. */
const GLOWS = [["#7aa2ff", "#b9a4ff"], ["#ffc9a8", "#c9a8ff"], ["#ffb3c1", "#ffd9a0"], ["#9fe3c2", "#9cc4ff"]];
const PHASES = 6;

const reducedQuery = () => matchMedia("(prefers-reduced-motion: reduce)");
const onReducedChange = (cb: () => void) => {
  reducedQuery().addEventListener("change", cb);
  return () => reducedQuery().removeEventListener("change", cb);
};
export const useReducedMotion = () => useSyncExternalStore(onReducedChange, () => reducedQuery().matches, () => false);

/** Aparición con rebote de cada elemento cuando le toca. */
const pop = (on: boolean) => `transition duration-700 ease-[cubic-bezier(.34,1.4,.5,1)] motion-reduce:transition-none ${on ? "translate-y-0 scale-100 opacity-100" : "translate-y-8 scale-90 opacity-0"}`;
const card = "rounded-3xl bg-white shadow-[0_24px_60px_-12px_rgba(15,20,25,0.22)]";
const pill = "flex items-center gap-3 rounded-full bg-white py-2.5 pl-2.5 pr-5 text-sm shadow-[0_14px_36px_-10px_rgba(15,20,25,0.22)]";

const TONES: Record<string, number> = { M: 210, I: 20, L: 280, S: 140, A: 340 };
const Face = ({ name, className = "size-9 text-sm" }: { name: string; className?: string }) => (
  <span className={`grid shrink-0 place-items-center rounded-full font-semibold ${className}`} style={{ background: `hsl(${TONES[name]} 70% 92%)`, color: `hsl(${TONES[name]} 55% 30%)` }}>
    {name}
  </span>
);

const Video = ({ className = "" }: { className?: string }) => (
  <div className={`relative grid place-items-center overflow-hidden rounded-2xl ${className}`} style={{ background: "linear-gradient(140deg, #1d1b33, #4b3f7a 55%, #8a4f7d)" }}>
    <span className="relative grid size-14 place-items-center rounded-full bg-white">
      <span className="absolute inset-0 rounded-full bg-white/50 motion-safe:animate-ping" />
      <Play className="relative ml-1 size-6 fill-[#e5484d] text-[#e5484d]" />
    </span>
    <span className="absolute right-3 top-3 flex items-center gap-1.5 rounded-lg bg-[#e5484d] px-2 py-1 text-xs font-semibold text-white">
      <span className="size-1.5 rounded-full bg-white motion-safe:animate-pulse" /> Nuevo
    </span>
    {/* Ondas de sonido */}
    <span className="absolute bottom-3 left-4 flex h-6 items-end gap-1">
      {[0, 1, 2, 3, 4, 5].map((i) => <span key={i} className="w-1 rounded-full bg-white/70 motion-safe:animate-wave" style={{ animationDelay: `${i * 0.13}s` }} />)}
    </span>
  </div>
);

/** Cifra que sube suavemente hasta su valor cuando la escena está activa. */
function Count({ to, on }: { to: number; on: boolean }) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = on ? Math.min(1, (now - start) / 1400) : 0;
      setValue(Math.round(to * (1 - (1 - t) ** 3)));
      if (on && t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [to, on]);
  return <>{value}</>;
}

const TOPICS = [["Video", Clapperboard], ["Música", Music], ["Directos", Radio], ["Arte", Palette], ["Pódcast", Mic], ["Gaming", Gamepad2]] as const;

function Communities({ phase }: { phase: number }) {
  const shown = 2 + phase * 2;
  const chosen = phase >= 3;
  return (
    <>
      <div className="rounded-3xl p-7 text-white shadow-[0_30px_70px_-15px_rgba(31,79,216,0.55)]" style={{ background: "linear-gradient(160deg, #161f52, #2f57d6 62%, #86a9ff)" }}>
        <p className="w-fit rounded-full bg-white/15 px-3 py-1 text-sm font-semibold">Comunidades</p>
        <p className="mt-4 text-2xl font-semibold">¿Qué creas?</p>
        <p className="text-sm text-white/80">Encuentra a tu gente</p>
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          {TOPICS.map(([name, Icon], i) => (
            <span key={name} className={`relative flex flex-col items-center gap-2 rounded-2xl py-4 text-sm font-medium ${chosen && i === 0 ? "bg-white text-ink" : "bg-white/15"} ${pop(i < shown)}`} style={{ transitionDelay: `${(i % 2) * 120}ms` }}>
              <Icon className="size-7" strokeWidth={1.6} />
              {name}
              {chosen && i === 0 && <span className="absolute -right-1.5 -top-1.5 grid size-6 place-items-center rounded-full bg-[#30a46c] text-white"><Check className="size-4" strokeWidth={3} /></span>}
            </span>
          ))}
        </div>
      </div>
      <div className={`mx-6 -mt-4 ${pop(phase >= 4)}`}>
        <p className={`${pill} motion-safe:animate-bob`}>
          <Face name="L" />
          <span><b>@leo</b> Bienvenido, cuéntanos qué haces</span>
        </p>
      </div>
    </>
  );
}

function Share({ phase }: { phase: number }) {
  return (
    <>
      <div className={`${card} p-5`}>
        <p className="flex items-center gap-2 text-sm"><Face name="I" /><b>@ivan</b></p>
        <p className="mt-3 flex h-12 items-center rounded-xl bg-canvas px-4 text-sm">
          {phase >= 1 ? <span className="inline-block overflow-hidden whitespace-nowrap border-r-2 border-accent motion-safe:animate-typing">youtube.com/@ivan_crea</span> : <span className="text-muted">Pega tu enlace</span>}
        </p>
        <p className="mt-4 flex items-center justify-between">
          <PlatformTag platform="youtube" />
          <span className={`rounded-full bg-ink px-6 py-2.5 text-sm font-semibold text-white transition duration-200 ${phase === 3 ? "scale-90 ring-8 ring-ink/15" : ""}`}>Publicar</span>
        </p>
      </div>
      <div className={`mt-4 ${card} p-4 ${pop(phase >= 4)}`}>
        <Video className="h-40" />
        <p className="mt-3 text-sm font-medium">Mi nuevo video, ¿qué te parece?</p>
      </div>
    </>
  );
}

function Support({ phase }: { phase: number }) {
  const notes = [
    ["S", "@sol te apoyó", Heart],
    ["A", "@ana: «¡Qué buen video!»", MessageCircle],
    ["M", "@mara te sigue", UserPlus],
  ] as const;
  return (
    <>
      <div className={`relative ${card} p-4`}>
        <Video className="h-44" />
        <p className="mt-3 flex items-center gap-4 text-sm text-muted">
          <span className="flex items-center gap-1.5 tabular-nums"><Heart className={`size-5 transition-transform duration-300 ${phase ? "scale-110 fill-[#e5484d] text-[#e5484d]" : ""}`} /> {18 + phase * 3}</span>
          <span className="flex items-center gap-1.5 tabular-nums"><MessageCircle className="size-5" /> {4 + (phase >= 2 ? 1 : 0)}</span>
          <span className="ml-auto rounded-full bg-accent-soft px-4 py-1.5 font-medium text-accent">{phase ? "Apoyado" : "Apoyar"}</span>
        </p>
        {/* Corazones que suben */}
        {phase > 0 && [0, 1, 2, 3, 4].map((i) => (
          <Heart key={i} className="absolute bottom-10 size-6 fill-[#e5484d] text-[#e5484d] opacity-0 motion-safe:animate-float" style={{ left: `${8 + i * 7}%`, animationDelay: `${i * 0.35}s` }} />
        ))}
      </div>
      <ul className="mt-4 space-y-3">
        {notes.map(([name, text, Icon], i) => (
          <li key={name} className={`${pill} ${pop(phase >= i + 2)}`} style={{ marginInline: `${i * 10}px` }}>
            <Face name={name} />
            <span className="min-w-0 truncate">{text}</span>
            <Icon className="ml-auto size-4 shrink-0 text-accent" />
          </li>
        ))}
      </ul>
    </>
  );
}

function Growth({ phase }: { phase: number }) {
  const bars = [28, 42, 35, 55, 48, 72, 94];
  const on = phase >= 1;
  return (
    <>
      <div className="grid grid-cols-3 gap-3">
        {([["Apoyos", 64], ["Aperturas", 128], ["Seguidores", 12]] as const).map(([name, total], i) => (
          <p key={name} className={`rounded-2xl bg-white p-4 text-xs text-muted shadow-[0_14px_36px_-10px_rgba(15,20,25,0.18)] ${pop(on)}`} style={{ transitionDelay: `${i * 90}ms` }}>
            {name}
            <span className="mt-1 block text-3xl font-semibold tabular-nums text-ink"><Count to={total} on={on} /></span>
          </p>
        ))}
      </div>
      <div className={`mt-3 ${card} p-6`}>
        <p className="flex items-center justify-between text-sm font-medium">
          Tu semana
          <span className={`rounded-full bg-ok-soft px-2.5 py-1 text-xs font-semibold text-ok ${pop(phase >= 3)}`}>▲ 38 %</span>
        </p>
        <div className="mt-5 flex h-48 items-end gap-3">
          {bars.map((h, i) => (
            <span key={i} className="flex-1 rounded-t-lg transition-[height] duration-1000 ease-[cubic-bezier(.34,1.4,.5,1)] motion-reduce:transition-none" style={{ height: on ? `${h}%` : "3%", transitionDelay: `${i * 80}ms`, background: i === bars.length - 1 ? "var(--color-accent)" : "#b7c7f2" }} />
          ))}
        </div>
      </div>
    </>
  );
}

const VIEWS = [Communities, Share, Support, Growth];

/** `onEnd` avisa al terminar la primera vuelta; `phaseMs` fija el ritmo. */
export function HeroDemo({ phaseMs = 850, onEnd }: { phaseMs?: number; onEnd?: () => void }) {
  const still = useReducedMotion();
  const [tick, setTick] = useState(0);
  const [paused, setPaused] = useState(false);
  const running = !still && !paused;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setTick((t) => t + 1), phaseMs);
    return () => clearInterval(id);
  }, [running, phaseMs]);

  const ended = tick >= SCENES.length * PHASES;
  useEffect(() => {
    if (ended) onEnd?.();
  }, [ended, onEnd]);

  const scene = Math.floor(tick / PHASES) % SCENES.length;
  const phase = still ? PHASES - 1 : tick % PHASES;
  // La escena que sale conserva su estado final mientras se desvanece
  const previous = tick >= PHASES ? (scene + SCENES.length - 1) % SCENES.length : -1;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <p className="sr-only">Animación: elegir tu comunidad, compartir lo que creas, recibir apoyo de otras personas y ver tus estadísticas.</p>

      <div aria-hidden className="relative min-h-0 flex-1 select-none overflow-hidden">
        {GLOWS[scene].map((color, i) => (
          <span key={i} className={`absolute size-[85%] rounded-full opacity-30 transition-[background] duration-1000 motion-safe:animate-bob ${i ? "bottom-2 right-0" : "left-0 top-2"}`} style={{ background: `radial-gradient(closest-side, ${color}, transparent)`, animationDelay: `${i * -3}s` }} />
        ))}
        {VIEWS.map((View, i) => (
          <div key={SCENES[i]} className={`absolute inset-0 flex items-center justify-center px-5 transition duration-700 motion-reduce:transition-none ${i === scene ? "opacity-100 blur-none" : "pointer-events-none translate-y-6 scale-95 opacity-0 blur-sm"}`}>
            <div className="w-full max-w-[28rem] min-[1440px]:[zoom:1.12] min-[1800px]:[zoom:1.28] [@media(max-height:700px)]:[zoom:0.9]">
              <View phase={i === scene ? phase : i === previous ? PHASES - 1 : 0} />
            </div>
          </div>
        ))}
      </div>

      <div className="flex shrink-0 items-center justify-center gap-1">
        {SCENES.map((name, i) => (
          <button key={name} type="button" aria-label={name} title={name} aria-pressed={i === scene} onClick={() => setTick(i * PHASES + (running ? 0 : PHASES - 1))} className="grid h-8 place-items-center px-1">
            <span aria-hidden className={`block h-1.5 overflow-hidden rounded-full bg-ink/15 transition-[width] duration-500 ${i === scene ? "w-10" : "w-1.5"}`}>
              <span className="block h-full rounded-full bg-ink transition-[width] ease-linear motion-reduce:transition-none" style={{ width: i === scene ? `${((phase + 1) / PHASES) * 100}%` : 0, transitionDuration: `${phaseMs}ms` }} />
            </span>
          </button>
        ))}
        {!still && (
          <button type="button" aria-label={paused ? "Reanudar la animación" : "Pausar la animación"} onClick={() => setPaused(!paused)} className="ml-2 grid size-8 place-items-center rounded-full text-muted hover:text-ink">
            {paused ? <Play aria-hidden className="size-3.5" /> : <Pause aria-hidden className="size-3.5" />}
          </button>
        )}
      </div>
    </div>
  );
}
