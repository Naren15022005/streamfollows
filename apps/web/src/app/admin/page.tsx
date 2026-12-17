"use client";

import Link from "@/components/link";
import { BarList, DailyColumns } from "@/components/admin/charts";
import { FormError, Loading } from "@/components/ui";
import { useRpc } from "@/lib/admin";
import { PLATFORMS, type Platform } from "@/lib/types";

type Count = { total: number; new_7d: number };
type Overview = {
  users: Count & { suspended: number };
  communities: Count;
  posts: Count;
  comments: Count;
  supports: Count;
  reports_open: number;
  daily: { day: string; users: number; posts: number; comments: number; supports: number }[];
  platforms: { platform: Platform; posts: number }[];
};

const TILES = [["users", "Usuarios"], ["communities", "Comunidades"], ["posts", "Publicaciones"], ["comments", "Comentarios"], ["supports", "Apoyos"]] as const;
const SERIES = [["users", "Registros"], ["posts", "Publicaciones"], ["comments", "Comentarios"], ["supports", "Apoyos"]] as const;

export default function Dashboard() {
  const { data, error } = useRpc<Overview>("admin_overview");
  if (error) return <FormError error={error} />;
  if (!data) return <Loading />;

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {TILES.map(([key, label]) => (
          <div key={key} className="card p-4">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="mt-1 text-4xl font-semibold tracking-tight">{data[key].total}</dd>
            <dd className="mt-1 text-xs text-muted">+{data[key].new_7d} en 7 días</dd>
          </div>
        ))}
      </dl>

      <p className="card flex flex-wrap gap-x-8 gap-y-2 p-4 text-sm">
        <Link href="/admin/reportes" className={`font-medium hover:underline ${data.reports_open ? "text-danger" : "text-muted"}`}>
          {data.reports_open} {data.reports_open === 1 ? "reporte abierto" : "reportes abiertos"} →
        </Link>
        <span className="text-muted">{data.users.suspended} {data.users.suspended === 1 ? "usuario suspendido" : "usuarios suspendidos"}</span>
      </p>

      <section aria-label="Actividad diaria" className="grid gap-3 sm:grid-cols-2">
        {SERIES.map(([key, label]) => (
          <div key={key} className="card p-4">
            <DailyColumns label={label} points={data.daily.map((d) => ({ day: d.day, value: d[key] }))} />
          </div>
        ))}
      </section>

      <details className="card p-4 text-sm">
        <summary className="cursor-pointer text-muted">Ver datos diarios en tabla</summary>
        <div className="mt-3 overflow-x-auto">
          <table className="data-table">
            <thead><tr><th>Día</th>{SERIES.map(([k, l]) => <th key={k}>{l}</th>)}</tr></thead>
            <tbody>
              {data.daily.map((d) => <tr key={d.day}><td>{d.day.slice(0, 10)}</td>{SERIES.map(([k]) => <td key={k}>{d[k]}</td>)}</tr>)}
            </tbody>
          </table>
        </div>
      </details>

      <section className="card max-w-md p-4">
        <h2 className="mb-4 text-sm font-medium">Publicaciones por plataforma</h2>
        {data.platforms.length ? (
          <BarList rows={[...data.platforms].sort((a, b) => b.posts - a.posts).map((p) => ({ label: PLATFORMS[p.platform]?.label ?? "Otra", value: p.posts }))} />
        ) : (
          <p className="text-sm text-muted">Sin publicaciones.</p>
        )}
      </section>
    </div>
  );
}
