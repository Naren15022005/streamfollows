import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Stream Follows",
    short_name: "Follows",
    description: "Red social para creadores de contenido en todas las redes.",
    lang: "es",
    start_url: "/inicio",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [{ src: "/favicon.ico", sizes: "any", type: "image/x-icon" }],
  };
}
