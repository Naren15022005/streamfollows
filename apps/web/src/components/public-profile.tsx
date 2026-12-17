"use client";

import { useParams } from "next/navigation";
import { useUser } from "@/lib/store";
import { ProfileView } from "./profile-view";
import { Empty, Loading } from "./ui";

export function PublicProfile() {
  const { handle } = useParams<{ handle: string }>();
  const { user, missing } = useUser("username", handle);
  if (user) return <ProfileView user={user} />;
  return missing ? <Empty text="No encontramos ese perfil." href="/comunidades" action="Ver comunidades" /> : <Loading />;
}
