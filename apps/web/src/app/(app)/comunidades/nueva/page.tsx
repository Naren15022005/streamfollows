"use client";

import { PendingLock } from "@/components/pending";
import { TagPicker } from "@/components/tags";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Guard } from "@/components/guard";
import { FormError, PageTitle } from "@/components/ui";
import { actions } from "@/lib/store";
import type { Tag } from "@/lib/types";

export default function NewCommunity() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [tags, setTags] = useState<Tag[]>([]);

  return (
    <Guard>
      {() => (
        <>
          <PageTitle title="Nueva comunidad" />
          <PendingLock><form
            className="space-y-4 py-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const { error: err, slug } = await actions.createCommunity(name, description, tags);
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
            <TagPicker legend="¿De qué trata?" value={tags} onChange={setTags} />
            <FormError error={error} />
            <button className="btn btn-primary">Crear comunidad</button>
          </form></PendingLock>
        </>
      )}
    </Guard>
  );
}
