import type { Metadata } from "next";
import { Suspense } from "react";
import { CommunityShell } from "@/components/community-shell";
import { Loading } from "@/components/ui";

// Contenido de miembros: no se indexa.
export const metadata: Metadata = { title: "Comunidad", robots: { index: false } };

export default function CommunityLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<Loading />}>
      <CommunityShell>{children}</CommunityShell>
    </Suspense>
  );
}
