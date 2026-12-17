import { Bell, CircleHelp, Compass, History, Home, LogIn, MessageCircle, Settings, User } from "lucide-react";

export type NavItem = { href: string; label: string; icon: typeof Home; match: string[]; mobile: boolean; rail?: false };

const explore = { href: "/comunidades", label: "Explorar", icon: Compass, match: ["/comunidades", "/c/"], mobile: true };
const how = { href: "/como-funciona", label: "Cómo funciona", icon: CircleHelp, match: ["/como-funciona"], mobile: true };

/** Con sesión. `mobile` marca las que caben en la barra inferior; `rail: false`, las que no van en el menú lateral. */
export const MEMBER_NAV: NavItem[] = [
  { href: "/inicio", label: "Social", icon: Home, match: ["/inicio", "/p/"], mobile: true },
  explore,
  { href: "/mensajes", label: "Mensajes", icon: MessageCircle, match: ["/mensajes"], mobile: true, rail: false },
  { href: "/notificaciones", label: "Avisos", icon: Bell, match: ["/notificaciones"], mobile: true, rail: false },
  { href: "/perfil", label: "Perfil", icon: User, match: ["/perfil", "/u/", "/estadisticas"], mobile: true, rail: false },
  { href: "/actividad", label: "Actividad", icon: History, match: ["/actividad"], mobile: false },
  { href: "/ajustes", label: "Ajustes", icon: Settings, match: ["/ajustes"], mobile: false },
];

export const GUEST_NAV: NavItem[] = [explore, how, { href: "/entrar", label: "Entrar", icon: LogIn, match: ["/entrar"], mobile: true }];

/** Enlaces de la cabecera pública. */
export const SITE_NAV = [how, explore];

export const isActive = (item: { match: string[] }, pathname: string) => item.match.some((m) => pathname.startsWith(m));
