import { Suspense } from "react";
import { CommunityView } from "@/components/community-view";

export default function Page() {
  return (
    <Suspense fallback={<p className="text-muted">Cargando…</p>}>
      <CommunityView />
    </Suspense>
  );
}
