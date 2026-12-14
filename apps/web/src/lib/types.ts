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

export type User = { id: string; handle: string; name: string };

export type Community = {
  id: string;
  slug: string;
  name: string;
  description: string;
  rules: string[];
  ownerId: string;
  memberIds: string[];
  demo: boolean;
};

export type Comment = { id: string; authorId: string; text: string; at: number };

export type Showcase = {
  id: string;
  communityId: string;
  authorId: string;
  platform: Platform;
  title: string;
  url: string;
  at: number;
  supporterIds: string[];
  comments: Comment[];
};

export type Db = {
  users: User[];
  communities: Community[];
  showcases: Showcase[];
  meId: string | null;
};
