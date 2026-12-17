"use client";

import Link from "@/components/link";
import { User } from "lucide-react";
import { useEffect, useState } from "react";
import { AuthHeading } from "@/components/auth-heading";
import { useHasSession } from "@/components/site-account";
import { SignInForm } from "@/components/sign-in-form";

/** Con sesión guardada se ofrece continuar; sin ella, el formulario. */
export function HomeAccess() {
  const signedIn = useHasSession();
  const [username, setUsername] = useState<string | null>(null);

  useEffect(() => {
    if (!signedIn) return;
    let alive = true;
    void (async () => {
      const { supabase } = await import("@/lib/supabase");
      const { data } = await supabase().auth.getSession();
      if (!data.session) return;
      const profile = await supabase().from("profiles").select("username").eq("id", data.session.user.id).maybeSingle();
      if (alive && profile.data) setUsername(profile.data.username);
    })();
    return () => { alive = false; };
  }, [signedIn]);

  if (!signedIn) return <SignInForm heading={<AuthHeading title="Inicia sesión" hint="Entra para crear, compartir y apoyar." />} />;

  return (
    <div className="text-center">
      <span aria-hidden className="mx-auto grid size-32 place-items-center rounded-full bg-canvas text-muted">
        <User className="size-14" strokeWidth={1.5} />
      </span>
      <p className="mt-6 min-h-8 text-2xl font-semibold tracking-tight">{username ? `@${username}` : "Tu sesión sigue abierta"}</p>
      <Link href="/inicio" className="btn btn-primary mt-8 h-12 w-full rounded-full text-base">Continuar</Link>
      <button
        type="button"
        className="btn mt-3 h-12 w-full rounded-full border-transparent text-base"
        onClick={async () => {
          const { supabase } = await import("@/lib/supabase");
          await supabase().auth.signOut({ scope: "local" });
          location.reload();
        }}
      >
        Usar otra cuenta
      </button>
    </div>
  );
}
