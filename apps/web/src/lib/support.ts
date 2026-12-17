export const OPEN_SECONDS = 20;

/** Segundos que faltan para poder apoyar; null si aún no se abrió el enlace. */
export function secondsLeft(openedAt: number | undefined, now: number) {
  if (openedAt === undefined) return null;
  return Math.max(0, Math.ceil(OPEN_SECONDS - (now - openedAt) / 1000));
}
