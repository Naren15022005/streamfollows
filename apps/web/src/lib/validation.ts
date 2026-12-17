export type SignUpInput = { username: string; email: string; password: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Devuelve el primer problema encontrado, o null. */
export function validateSignUp({ username, email, password }: SignUpInput): string | null {
  if (!/^[A-Za-z0-9_]{3,24}$/.test(username)) return "El usuario necesita de 3 a 24 letras, números o guion bajo.";
  if (!EMAIL.test(email.trim())) return "Escribe un correo válido.";
  if (password.length < 8 || password.length > 72) return "La contraseña necesita entre 8 y 72 caracteres.";
  return null;
}

export function validateSignIn(email: string, password: string): string | null {
  if (!EMAIL.test(email.trim())) return "Escribe un correo válido.";
  if (!password) return "Escribe tu contraseña.";
  return null;
}
