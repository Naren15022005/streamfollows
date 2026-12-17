"use client";

import { Guard } from "@/components/guard";
import { ProfileView } from "@/components/profile-view";

// Enlace directo a la pestaña de estadísticas del perfil.
export default function StatsPage() {
  return <Guard>{(me) => <ProfileView user={me} initialTab="stats" />}</Guard>;
}
