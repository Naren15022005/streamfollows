import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { ErrorReporter } from "@/components/error-reporter";
import { THEME_SCRIPT } from "@/lib/theme-keys";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });

const description = "Una comunidad para creadores de contenido: comparte tus videos, directos, música o arte de cualquier red y crece con apoyo de personas reales.";

export const metadata: Metadata = {
  metadataBase: new URL("https://streamfollows.vercel.app"),
  title: { default: "Stream Follows", template: "%s · Stream Follows" },
  description,
  alternates: { canonical: "./" },
  openGraph: { type: "website", siteName: "Stream Follows", locale: "es", url: "./" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // El atributo del menú plegado se pone antes de pintar, para que no dé un salto al cargar.
    <html lang="es" className={`${geist.variable} antialiased`} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.getItem("sf-rail")==="1")document.documentElement.setAttribute("data-rail-collapsed","")}catch(e){}` }} />
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        {children}
        <ErrorReporter />
      </body>
    </html>
  );
}
