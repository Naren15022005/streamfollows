"use client";

import { useState } from "react";
import { BarList, DailyColumns } from "@/components/admin/charts";
import Link from "@/components/link";
import { Empty, FormError, Loading } from "@/components/ui";
import { formatPoints } from "@/lib/points";
import { useQuery } from "@/lib/social";
import { supabase } from "@/lib/supabase";
import { PLATFORMS, SOCIAL, type Platform } from "@/lib/types";

const METRICS = [
  ["likes", "Me gusta"],
  ["comments", "Comentarios"],
  ["supports", "Apoyos"],
  ["opens", "Aperturas"],
  ["followers", "Seguidores"],
] as const;
type Metric = (typeof METRICS)[number][0];
type Totals = Record<Metric, number>;

type Stats = {
  days: number;
  totals: Totals;
  previous: Totals;
  all_time: Totals & { posts: number };
  daily: ({ day: string } & Totals)[] | null;
  by_community: { slug: string; name: string; total: number }[];
  by_platform: { platform: Platform; total: number }[];
  top_posts: { id: string; title: string; kind: string; total: number }[];
  given: { likes: number; comments: number; supports: number };
  points: { balance: number; earned: number; spent: number };
};

const PERIODS = [[7, "7 días"], [30, "30 días"], [90, "90 días"], [365, "1 año"]] as const;

/** Agrupa días para que las columnas sigan siendo legibles en periodos largos. */
function buckets(daily: ({ day: string } & Totals)[], metric: Metric) {
  const size = daily.length > 120 ? 30 : daily.length > 31 ? 7 : 1;
  const out: { day: string; value: number }[] = [];
  // Se agrupa desde el final: el tramo incompleto queda al principio.
  for (let end = daily.length; end > 0; end -= size) {
    const chunk = daily.slice(Math.max(0, end - size), end);
    out.unshift({ day: chunk[0].day, value: chunk.reduce((n, d) => n + d[metric], 0) });
  }
  return { points: out, unit: size === 1 ? "por día" : size === 7 ? "por semana" : "cada 30 días" };
}

/** Variación frente al periodo anterior, dicha con palabras y no solo con color. */
function Change({ now, before }: { now: number; before: number }) {
  const diff = now - before;
  if (!diff) return <span className="text-muted">Igual que antes</span>;
  return (
    <span className={diff > 0 ? "text-ok" : "text-danger"}>
      {diff > 0 ? "▲" : "▼"} {Math.abs(diff)} {diff > 0 ? "más" : "menos"}
    </span>
  );
}

const Card = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="card p-4">
    <h2 className="mb-3 text-sm font-semibold">{title}</h2>
    {children}
  </section>
);

function Report({ data, days }: { data: Stats; days: number }) {
  const [metric, setMetric] = useState<Metric>("likes");
  const label = METRICS.find(([key]) => key === metric)![1];
  const chart = buckets(data.daily ?? [], metric);

  if (METRICS.every(([key]) => !data.all_time[key])) {
    return <Empty text="Todavía no hay datos. Cuando otras personas reaccionen a lo que publiques, lo verás aquí." href="/inicio" action="Publicar algo" />;
  }

  return (
    <>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {METRICS.map(([key, name]) => (
          <div key={key} className="card p-4">
            <dt className="text-xs text-muted">{name}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">{data.totals[key]}</dd>
            <dd className="mt-1 text-xs"><Change now={data.totals[key]} before={data.previous[key]} /></dd>
            <dd className="text-xs text-muted">{data.all_time[key]} en total</dd>
          </div>
        ))}
        <div className="card p-4">
          <dt className="text-xs text-muted">Publicaciones</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">{data.all_time.posts}</dd>
          <dd className="mt-1 text-xs text-muted">en total</dd>
        </div>
      </dl>

      <Card title={`Evolución ${chart.unit}`}>
        <div role="group" aria-label="Qué medir" className="mb-4 flex flex-wrap gap-1.5">
          {METRICS.map(([key, name]) => (
            <button key={key} type="button" aria-pressed={metric === key} onClick={() => setMetric(key)} className={`h-8 rounded-full px-3 text-xs font-medium ${metric === key ? "bg-ink text-on-ink" : "bg-subtle text-muted hover:text-ink"}`}>
              {name}
            </button>
          ))}
        </div>
        <DailyColumns label={label} points={chart.points} total={`${data.totals[metric]} en ${days} días`} />
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-muted">Ver en tabla</summary>
          <div className="mt-2 max-h-64 overflow-auto">
            <table className="data-table">
              <thead><tr><th>Desde</th><th>{label}</th></tr></thead>
              <tbody>{chart.points.map((p) => <tr key={p.day}><td>{p.day}</td><td>{p.value}</td></tr>)}</tbody>
            </table>
          </div>
        </details>
      </Card>

      <Card title="De dónde llega">
        {!data.by_platform.length && !data.by_community.length && <p className="text-sm text-muted">Sin reacciones en este periodo.</p>}
        {data.by_platform.length > 0 && (
          <>
            <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Por red</h3>
            <BarList rows={data.by_platform.map((p) => ({ label: PLATFORMS[p.platform]?.label ?? p.platform, value: p.total }))} />
          </>
        )}
        {data.by_community.length > 0 && (
          <>
            <h3 className="mb-2 mt-5 text-xs font-medium uppercase tracking-wide text-muted">Por comunidad</h3>
            <BarList rows={data.by_community.map((c) => ({ label: c.slug === SOCIAL ? "Estados" : c.name, value: c.total }))} />
          </>
        )}
      </Card>

      {data.top_posts.length > 0 && (
        <Card title="Tus mejores publicaciones">
          <ol className="space-y-2">
            {data.top_posts.map((p) => (
              <li key={p.id} className="flex items-baseline justify-between gap-3 text-sm">
                <Link href={`/p/${p.id}`} className="min-w-0 truncate hover:underline">{p.title}</Link>
                <span className="shrink-0 text-xs tabular-nums text-muted">{p.total} {p.total === 1 ? "reacción" : "reacciones"}</span>
              </li>
            ))}
          </ol>
        </Card>
      )}

      <Card title="Lo que das y lo que recibes">
        <table className="data-table">
          <thead><tr><th><span className="sr-only">Tipo</span></th><th>Diste</th><th>Recibiste</th></tr></thead>
          <tbody>
            {METRICS.slice(0, 3).map(([key, name]) => (
              <tr key={key}><td>{name}</td><td>{data.given[key as "likes" | "comments" | "supports"]}</td><td>{data.totals[key]}</td></tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card title="Puntos">
        <dl className="grid grid-cols-3 gap-3 text-sm">
          {([["Saldo", data.points.balance], ["Ganados", data.points.earned], ["Gastados", data.points.spent]] as const).map(([name, value]) => (
            <div key={name}>
              <dt className="text-xs text-muted">{name}</dt>
              <dd className="mt-1 font-semibold tabular-nums">{formatPoints(value)}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <p className="px-1 text-xs text-muted">No se muestra quién reacciona: es privado. No se cuentan tus propias reacciones.</p>
    </>
  );
}

/** Pestaña «Estadísticas» del perfil propio. */
export function StatsPanel({ me }: { me: string }) {
  const [days, setDays] = useState<number>(30);
  const { data, error } = useQuery<Stats>(`stats:${me}:${days}`, () =>
    supabase().rpc("my_stats", { p_days: days, p_tz: Intl.DateTimeFormat().resolvedOptions().timeZone }),
  );

  return (
    <>
      <p className="px-1 text-xs text-muted">Solo las ves tú.</p>
      <div role="group" aria-label="Periodo" className="card grid grid-cols-4 gap-1 p-1">
        {PERIODS.map(([value, name]) => (
          <button key={value} type="button" aria-pressed={days === value} onClick={() => setDays(value)} className={`rounded-md py-2 text-sm ${days === value ? "bg-ink font-semibold text-on-ink" : "text-muted hover:bg-subtle"}`}>
            {name}
          </button>
        ))}
      </div>
      <FormError error={error} />
      {!data && !error && <Loading />}
      {data && <Report data={data} days={days} />}
    </>
  );
}
