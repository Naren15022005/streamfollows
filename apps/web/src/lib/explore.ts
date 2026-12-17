import type { Community, Tag } from "./types";

// Orden de Explorar calculado en el equipo, con lo que ya se sabe de cada comunidad.

const COMMON = new Set("para como con los las del que una unos unas sobre entre desde hasta donde cuando tambien muy mas comunidad comunidades grupo grupos gente persona personas contenido comparte compartir apoyo apoyar crear creadores ejemplo demo".split(" "));

const words = (c: Community) =>
  new Set(`${c.name} ${c.description}`.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !COMMON.has(w)));

/** Número estable entre 0 y 1 para una semilla y una clave: el orden rota en cada visita. */
function jitter(seed: number, key: string) {
  let h = Math.floor(seed * 2 ** 31);
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 2654435761);
  h ^= h >>> 15;
  return (Math.imul(h, 2246822519) >>> 0) / 2 ** 32;
}

/** De más a menos afín: etiquetas en común, tamaño, novedad y un poco de rotación. `all` va de antigua a nueva. */
export function recommend(all: Community[], mine: Set<Tag>, seed: number) {
  const age = new Map(all.map((c, i) => [c.id, all.length > 1 ? i / (all.length - 1) : 1]));
  const score = (c: Community) =>
    3 * c.tags.filter((t) => mine.has(t)).length + Math.log2(1 + c.memberCount) + 1.5 * age.get(c.id)! + 2 * jitter(seed, c.id) - (c.demo ? 2 : 0);
  return all.map((c) => [c, score(c)] as const).sort((a, b) => b[1] - a[1]).map(([c]) => c);
}

/** Las que comparten temas con `base`, de la más parecida a la menos. */
export function similar(base: Community, all: Community[]) {
  const own = words(base);
  return all
    .filter((c) => c.id !== base.id)
    .map((c) => [c, 2 * c.tags.filter((t) => base.tags.includes(t)).length + [...words(c)].filter((w) => own.has(w)).length] as const)
    .filter(([, n]) => n > 0)
    .sort((a, b) => b[1] - a[1] || b[0].memberCount - a[0].memberCount)
    .map(([c]) => c);
}
