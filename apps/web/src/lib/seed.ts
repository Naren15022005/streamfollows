import type { Db, Platform, Showcase } from "./types";

// Datos de ejemplo: personas y enlaces ficticios.
const HOUR = 3_600_000;
const BASE = Date.UTC(2026, 11, 14, 12);

const show = (
  id: string,
  communityId: string,
  authorId: string,
  platform: Platform,
  title: string,
  url: string,
  hoursAgo: number,
  supporterIds: string[],
): Showcase => ({
  id,
  communityId,
  authorId,
  platform,
  title,
  url,
  at: BASE - hoursAgo * HOUR,
  supporterIds,
  comments: [],
});

export const seed: Db = {
  meId: null,
  users: [
    { id: "u1", handle: "lucia.beats", name: "Lucía Beats" },
    { id: "u2", handle: "tomasplays", name: "Tomás Plays" },
    { id: "u3", handle: "nico.cocina", name: "Nico Cocina" },
    { id: "u4", handle: "vale.dibuja", name: "Vale Dibuja" },
  ],
  communities: [
    {
      id: "c1",
      slug: "directos-nocturnos",
      name: "Directos nocturnos",
      description: "Streamers de Twitch y Kick que se acompañan en horas de poca audiencia.",
      rules: ["Comenta antes de publicar", "Quédate un rato, no solo entres y salgas", "Nada de bots"],
      ownerId: "u2",
      memberIds: ["u1", "u2", "u4"],
    },
    {
      id: "c2",
      slug: "musica-independiente",
      name: "Música independiente",
      description: "Comparte tu tema nuevo y recibe escucha honesta de otros artistas.",
      rules: ["Escucha antes de opinar", "Crítica con respeto", "Solo música propia"],
      ownerId: "u1",
      memberIds: ["u1", "u3"],
    },
    {
      id: "c3",
      slug: "creadores-desde-cero",
      name: "Creadores desde cero",
      description: "Para quienes empiezan: menos de mil seguidores y muchas ganas.",
      rules: ["Aquí no hay preguntas tontas", "Apoya al menos a dos personas por ronda"],
      ownerId: "u3",
      memberIds: ["u2", "u3", "u4"],
    },
  ],
  showcases: [
    show("s1", "c1", "u2", "twitch", "Speedrun en directo: intento número 200", "https://www.twitch.tv/ejemplo", 2, ["u4"]),
    show("s2", "c1", "u4", "kick", "Dibujando sus mascotas en vivo", "https://kick.com/ejemplo", 5, ["u1", "u2"]),
    show("s3", "c2", "u1", "spotify", "Nuevo sencillo: «Lluvia en enero»", "https://open.spotify.com/ejemplo", 3, ["u3"]),
    show("s4", "c3", "u3", "youtube", "Pan sin amasar para principiantes", "https://www.youtube.com/ejemplo", 8, ["u2"]),
    show("s5", "c3", "u4", "tiktok", "Time-lapse de un retrato en 30 s", "https://www.tiktok.com/@ejemplo", 20, []),
  ],
};
