import type { MetadataRoute } from "next";

/** Solo páginas públicas. */
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/como-funciona", "/comunidades", "/privacidad", "/soporte"].map((path) => ({ url: `https://streamfollows.vercel.app${path}` }));
}
