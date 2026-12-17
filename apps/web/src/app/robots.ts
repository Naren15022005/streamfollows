import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/ajustes", "/inicio", "/perfil", "/notificaciones", "/grupos", "/jugadores", "/publicar", "/mensajes", "/actividad", "/estadisticas"] },
    sitemap: "https://streamfollows.vercel.app/sitemap.xml",
  };
}
