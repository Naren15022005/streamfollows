"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { actions } from "@/lib/store";

export default function SignIn() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="card mx-auto max-w-md"
      onSubmit={(e) => {
        e.preventDefault();
        const err = actions.signIn(name);
        setError(err);
        if (!err) router.push("/comunidades");
      }}
    >
      <h1 className="font-display text-2xl font-extrabold">Entra al demo</h1>
      <p className="mt-2 text-sm text-muted">Solo un nombre. No pedimos correo ni contraseña.</p>
      <label className="mt-5 block text-sm font-medium" htmlFor="name">Tu nombre</label>
      <input id="name" className="field mt-1" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
      {error && <p role="alert" className="mt-2 text-sm text-brand">{error}</p>}
      <button className="btn btn-primary mt-4 w-full">Entrar</button>
    </form>
  );
}
