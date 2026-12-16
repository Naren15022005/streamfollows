export type SignUpInput = { name: string; username: string; email: string; password: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Devuelve el primer problema encontrado, o null. */
export function validateSignUp({ name, username, email, password }: SignUpInput): string | null {
  if (name.trim().length < 3) return "Escribe un nombre de al menos 3 caracteres.";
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

export function validateNewPassword(password: string, confirm: string): string | null {
  if (password.length < 8 || password.length > 72) return "La contraseña necesita entre 8 y 72 caracteres.";
  if (password !== confirm) return "Las contraseñas no coinciden.";
  return null;
}

export function validateResetEmail(email: string): string | null {
  if (!EMAIL.test(email.trim())) return "Escribe un correo válido.";
  return null;
}
