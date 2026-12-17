"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Guard } from "@/components/guard";
import { FormError, PageTitle } from "@/components/ui";
import { actions } from "@/lib/store";

export default function NewCommunity() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <Guard>
      {() => (
        <>
          <PageTitle title="Nueva comunidad" />
          <form
            className="panel space-y-4 p-5"
            onSubmit={async (e) => {
              e.preventDefault();
              const { error: err, slug } = await actions.createCommunity(name, description);
              setError(err);
              if (!err) router.push(`/c/${slug}`);
            }}
          >
            <div>
              <label className="label" htmlFor="name">Nombre</label>
              <input id="name" className="field" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="desc">¿Para quién es?</label>
              <textarea id="desc" rows={3} className="field" maxLength={200} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <FormError error={error} />
            <button className="btn btn-primary">Crear comunidad</button>
          </form>
        </>
      )}
    </Guard>
  );
}
