import type { Metadata } from "next";

// Contenido de miembros: no se indexa.
export const metadata: Metadata = { title: "Publicación", robots: { index: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
