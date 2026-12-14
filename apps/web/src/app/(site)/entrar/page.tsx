"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormError } from "@/components/ui";
import { actions } from "@/lib/store";

export default function SignIn() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="mx-auto max-w-sm py-20"
      onSubmit={(e) => {
        e.preventDefault();
        const err = actions.signIn(name);
        setError(err);
        if (!err) router.push("/inicio");
      }}
    >
      <h1 className="text-2xl font-semibold tracking-tight">Entrar al demo</h1>
      <p className="mt-2 text-sm text-muted">Solo un nombre. Sin correo ni contraseña.</p>
      <label className="label mt-8" htmlFor="name">Nombre</label>
      <input id="name" className="field" maxLength={40} autoComplete="nickname" value={name} onChange={(e) => setName(e.target.value)} />
      <div className="mt-2"><FormError error={error} /></div>
      <button className="btn btn-primary mt-4 w-full">Continuar</button>
    </form>
  );
}
