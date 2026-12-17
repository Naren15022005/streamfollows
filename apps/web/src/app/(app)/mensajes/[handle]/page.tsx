import type { Metadata } from "next";
import { Suspense } from "react";
import { ConversationPage } from "./conversation-page";
import { Loading } from "@/components/ui";

export const metadata: Metadata = { title: "Conversación" };

export default function Page() {
  return (
    <Suspense fallback={<Loading />}>
      <ConversationPage />
    </Suspense>
  );
}
