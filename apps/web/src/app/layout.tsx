import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist } from "next/font/google";
import { Header } from "@/components/header";
import "./globals.css";

const body = Geist({ variable: "--font-body", subsets: ["latin"] });
const head = Bricolage_Grotesque({ variable: "--font-head", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Stream Follows — apoyo real entre creadores",
  description: "Comunidades donde creadores de carne y hueso se apoyan entre sí. Sin bots.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${body.variable} ${head.variable} antialiased`}>
      <body className="flex min-h-screen flex-col">
        <Header />
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
        <footer className="border-t border-line px-4 py-6 text-center text-sm text-muted">
          Demo · los datos son de ejemplo y se guardan solo en tu navegador.
        </footer>
      </body>
    </html>
  );
}
