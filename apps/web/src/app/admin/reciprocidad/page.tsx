"use client";

import { useState } from "react";
import { FormError, Loading } from "@/components/ui";
import { useRpc } from "@/lib/admin";

type Row = { user_a: string; user_b: string; a_to_b: number; b_to_a: number };

export default function Reciprocity() {
  const [days, setDays] = useState(7);
  const { data, error } = useRpc<Row[]>("admin_reciprocity", { p_days: days });

  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <p className="max-w-lg text-sm text-muted">Pares de cuentas que se apoyan mutuamente. No prueba abuso: sirve para revisar posibles intercambios automatizados.</p>
        <select aria-label="Periodo" className="field w-auto" value={days} onChange={(e) => setDays(Number(e.target.value))}>
          {[7, 14, 30].map((d) => <option key={d} value={d}>Últimos {d} días</option>)}
        </select>
      </div>
      <FormError error={error} />
      {!data && !error && <Loading />}
      {data?.length === 0 && <p className="card py-10 text-center text-sm text-muted">Nada que mostrar.</p>}
      {!!data?.length && (
        <div className="card relative overflow-x-auto p-2">
          <table className="data-table">
            <thead><tr><th>Cuenta A</th><th>Cuenta B</th><th>A → B</th><th>B → A</th></tr></thead>
            <tbody>
              {data.map((r) => (
                <tr key={`${r.user_a}-${r.user_b}`}><td>@{r.user_a}</td><td>@{r.user_b}</td><td>{r.a_to_b}</td><td>{r.b_to_a}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
