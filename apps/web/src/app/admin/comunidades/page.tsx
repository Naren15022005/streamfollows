"use client";

import Link from "@/components/link";
import { AdminList } from "@/components/admin/list";
import { shortDate } from "@/lib/admin";

type Row = {
  id: string; slug: string; name: string; visibility: "public" | "private";
  member_count: number; posts_count: number; open_reports: number; created_at: string; total_count: number;
};

export default function AdminCommunities() {
  return (
    <AdminList<Row> fn="admin_communities" searchLabel="Buscar comunidad">
      {(rows) => (
        <div className="card relative overflow-x-auto p-2">
          <table className="data-table">
            <thead><tr><th>Comunidad</th><th>Visibilidad</th><th>Miembros</th><th>Publicaciones</th><th>Reportes abiertos</th><th>Creada</th></tr></thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td><Link href={`/c/${c.slug}`} className="font-medium hover:underline">{c.name}</Link></td>
                  <td>{c.visibility === "public" ? "Pública" : "Privada"}</td>
                  <td>{c.member_count}</td>
                  <td>{c.posts_count}</td>
                  <td className={c.open_reports ? "font-medium text-danger" : "text-muted"}>{c.open_reports}</td>
                  <td>{shortDate(c.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminList>
  );
}
