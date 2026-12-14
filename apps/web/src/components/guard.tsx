"use client";

import { useDb } from "@/lib/store";
import type { User } from "@/lib/types";
import { Empty, Loading } from "./ui";

/** Muestra el contenido solo con sesión iniciada. */
export function Guard({ children }: { children: (me: User) => React.ReactNode }) {
  const db = useDb();
  const me = db.users.find((u) => u.id === db.meId);
  if (!db.ready) return <Loading />;
  if (!me) return <Empty text="Necesitas entrar para ver esta página." href="/entrar" action="Iniciar sesión" />;
  return <>{children(me)}</>;
}
