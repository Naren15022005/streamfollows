"use client";

import { useParams } from "next/navigation";
import { useDb } from "@/lib/store";
import { ProfileView } from "./profile-view";
import { Empty, Loading } from "./ui";

export function PublicProfile() {
  const { handle } = useParams<{ handle: string }>();
  const db = useDb();
  const user = db.users.find((u) => u.handle === handle);
  if (user) return <ProfileView user={user} />;
  return db.ready ? <Empty text="No encontramos ese perfil." href="/comunidades" action="Ver comunidades" /> : <Loading />;
}
