"use client";

import { useRouter } from "next/navigation";
import { Composer } from "@/components/composer";
import { Guard } from "@/components/guard";
import { PageTitle } from "@/components/ui";

export default function NewPost() {
  const router = useRouter();
  return (
    <Guard>
      {() => (
        <>
          <PageTitle title="Publicar" />
          <Composer expanded onDone={() => router.push("/inicio")} />
        </>
      )}
    </Guard>
  );
}
