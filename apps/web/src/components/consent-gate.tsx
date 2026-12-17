"use client";

import Link from "@/components/link";
import { useState } from "react";
import { PRIVACY_VERSION } from "@/lib/privacy";
import { mutate, useQuery } from "@/lib/social";
import { actions, useDb } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { FormError } from "./ui";

/** Las cuentas creadas sin aceptar el aviso deben hacerlo antes de seguir. */
export function ConsentGate({ children }: { children: React.ReactNode }) {
  const { meId, mustChangePassword } = useDb();
  const [error, setError] = useState<string | null>(null);
  const { data, reload } = useQuery<{ version: string }[]>(meId ? `consent:${meId}` : null, () =>
    supabase().from("consents").select("version").eq("user_id", meId!).eq("version", PRIVACY_VERSION),
  );
  // Con contraseña temporal no se puede aceptar todavía; se deja pasar a Ajustes.
  if (!meId || mustChangePassword || !data || data.length > 0) return <>{children}</>;

  return (
    <div className="py-20 text-center">
      <h1 className="text-xl font-semibold">Antes de continuar</h1>
      <p className="mx-auto mt-3 max-w-sm text-sm text-muted">
        Necesitamos que leas y aceptes el <Link href="/privacidad" target="_blank" className="text-accent underline">aviso de privacidad</Link>.
      </p>
      <div className="mt-6 flex justify-center gap-3">
        <button
          type="button"
          className="btn btn-primary"
          onClick={async () => {
            const err = await mutate("accept_privacy", { p_version: PRIVACY_VERSION });
            setError(err);
            if (!err) reload();
          }}
        >
          Aceptar y continuar
        </button>
        <button type="button" className="btn" onClick={() => actions.signOut()}>Cerrar sesión</button>
      </div>
      <FormError error={error} />
    </div>
  );
}
