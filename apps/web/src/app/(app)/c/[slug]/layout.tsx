import { Suspense } from "react";
import { CommunityShell } from "@/components/community-shell";
import { Loading } from "@/components/ui";

export default function CommunityLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<Loading />}>
      <CommunityShell>{children}</CommunityShell>
    </Suspense>
  );
}
