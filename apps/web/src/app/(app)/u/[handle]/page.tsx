import { Suspense } from "react";
import { PublicProfile } from "@/components/public-profile";
import { Loading } from "@/components/ui";

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <PublicProfile />
    </Suspense>
  );
}
