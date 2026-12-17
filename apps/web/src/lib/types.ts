// Tipos de dominio del demo. Se alinearán con docs/API.md cuando exista.
export const PLATFORMS = {
  youtube: { label: "YouTube", color: "#ff3d3d", hosts: ["youtube.com", "youtu.be"] },
  twitch: { label: "Twitch", color: "#9b6bff", hosts: ["twitch.tv"] },
  kick: { label: "Kick", color: "#3ecf4a", hosts: ["kick.com"] },
  tiktok: { label: "TikTok", color: "#22c7d6", hosts: ["tiktok.com"] },
  instagram: { label: "Instagram", color: "#e4479a", hosts: ["instagram.com"] },
  facebook: { label: "Facebook", color: "#3d8bff", hosts: ["facebook.com", "fb.watch"] },
  spotify: { label: "Spotify", color: "#1db954", hosts: ["spotify.com"] },
} as const;

export type Platform = keyof typeof PLATFORMS;

// Las mismas claves que admite la base (máximo MAX_TAGS por perfil o comunidad).
export const TAGS = {
  creator: "Creadores",
  video: "Video",
  music: "Música",
  live: "Directos",
  art: "Arte",
  podcast: "Pódcast",
  design: "Diseño",
  tech: "Tecnología",
  education: "Educación",
  gamer: "Gaming",
} as const;
export const MAX_TAGS = 3;
export type Tag = keyof typeof TAGS;

/** Comunidad de sistema donde viven las publicaciones libres. */
export const SOCIAL = "social";

export type User = { id: string; handle: string; name: string; tags: Tag[]; avatar: string | null };

export type Community = {
  id: string;
  slug: string;
  name: string;
  description: string;
  rules: string[];
  ownerId: string;
  memberIds: string[];
  memberCount: number;
  demo: boolean;
  tags: Tag[];
};

export type Comment = { id: string; authorId: string; text: string; at: number };

export type Showcase = {
  id: string;
  image: string | null;
  communityId: string;
  authorId: string;
  platform: Platform;
  title: string;
  url: string;
  at: number;
  /** `discussion` es texto libre, sin enlace ni apoyos. */
  kind: "showcase" | "discussion" | "live";
  body: string;
  likeCount: number;
  likedByMe: boolean;
  supportCount: number;
  supportedByMe: boolean;
  commentCount: number;
  /** Vacío hasta abrir la publicación. */
  comments: Comment[];
};

export type Db = {
  users: User[];
  communities: Community[];
  showcases: Showcase[];
  meId: string | null;
  /** Cuándo abriste cada enlace. */
  opens: Record<string, number>;
  /** Cuántas personas abrieron cada publicación tuya. */
  openCounts: Record<string, number>;
  /** Tu cuenta aún espera la aprobación del administrador. */
  pending: boolean;
  /** Entró con una contraseña temporal y debe cambiarla. */
  mustChangePassword: boolean;
};
