export const PWNED_TEXT = "Esa contraseña aparece en filtraciones conocidas. Elige otra.";

/**
 * Consulta Have I Been Pwned enviando solo los 5 primeros caracteres del SHA-1.
 * Si el servicio no responde, no bloquea.
 */
export async function isPwned(password: string) {
  try {
    const bytes = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(password));
    const hash = [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
    const response = await fetch(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`, { signal: AbortSignal.timeout(4000) });
    if (!response.ok) return false;
    return (await response.text()).split("\n").some((line) => line.startsWith(hash.slice(5) + ":"));
  } catch {
    return false;
  }
}
