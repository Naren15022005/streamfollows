import type { Metadata } from "next";
import { Suspense } from "react";
import { SupportForm } from "@/components/support-form";
import { Loading } from "@/components/ui";

export const metadata: Metadata = { title: "Soporte" };

export default function Support() {
  return (
    <div className="mx-auto max-w-md py-10">
      <h1 className="text-3xl font-semibold tracking-tight">Soporte</h1>
      <p className="mt-2 text-sm text-muted">Tu mensaje llega al panel de la administración. No necesitas iniciar sesión.</p>
      <Suspense fallback={<Loading />}>
        <SupportForm />
      </Suspense>
    </div>
  );
}
