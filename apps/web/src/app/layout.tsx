import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { DemoBanner } from "@/components/demo-banner";
import "./globals.css";

const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Stream Follows", template: "%s · Stream Follows" },
  description: "Red social para gamers y creadores: grupos para jugar, chat y rondas de apoyo sin bots.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${geist.variable} antialiased`}>
      <body>
        <DemoBanner />
        {children}
      </body>
    </html>
  );
}
