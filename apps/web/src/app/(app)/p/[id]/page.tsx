import { Suspense } from "react";
import { PostDetail } from "@/components/post-detail";
import { Loading } from "@/components/ui";

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <PostDetail />
    </Suspense>
  );
}
