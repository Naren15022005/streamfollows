"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Guard } from "@/components/guard";
import { FormError, PageTitle } from "@/components/ui";
import { actions } from "@/lib/store";
import type { User } from "@/lib/types";

function Settings({ me }: { me: User }) {
  const router = useRouter();
  const [name, setName] = useState(me.name);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  return (
    <>
      <PageTitle title="Ajustes" />
      <form
        className="panel space-y-4 p-5"
        onSubmit={(e) => {
          e.preventDefault();
          const err = actions.rename(name);
          setError(err);
          setSaved(!err);
        }}
      >
        <div>
          <label className="label" htmlFor="name">Nombre visible</label>
          <input id="name" className="field" maxLength={40} value={name} onChange={(e) => { setName(e.target.value); setSaved(false); }} />
        </div>
        <FormError error={error} />
        {saved && <p role="status" className="text-sm text-ok">Guardado.</p>}
        <button className="btn btn-primary">Guardar</button>
      </form>
      <div className="panel mt-4 divide-y divide-line">
        <div className="flex items-center justify-between gap-4 p-5">
          <p className="text-sm">Cerrar la sesión en este navegador.</p>
          <button type="button" className="btn" onClick={() => { actions.signOut(); router.push("/"); }}>Cerrar sesión</button>
        </div>
        <div className="flex items-center justify-between gap-4 p-5">
          <p className="text-sm">Borrar tus datos y volver a los de ejemplo.</p>
          <button type="button" className="btn text-danger" onClick={() => { if (confirm("¿Borrar todos los datos del demo en este navegador?")) { actions.reset(); router.push("/"); } }}>Restablecer demo</button>
        </div>
      </div>
    </>
  );
}

export default function SettingsPage() {
  return <Guard>{(me) => <Settings me={me} />}</Guard>;
}
