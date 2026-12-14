const MESSAGES: Record<string, string> = {
  suspended: "Tu cuenta está suspendida.",
  auth_required: "Entra para continuar.",
  not_member: "Únete a la comunidad primero.",
  not_found: "No encontramos ese contenido.",
  banned: "No puedes participar en esta comunidad.",
  forbidden: "No tienes permiso para hacer eso.",
  own_entry: "No puedes hacerlo en tu propia publicación.",
  owner_cannot_leave: "Quien funda la comunidad no puede salir.",
  comment_first: "Antes de publicar, comenta el trabajo de otra persona en esta comunidad.",
  daily_limit: "Alcanzaste el límite de 2 publicaciones al día.",
  rate_limited: "Vas muy rápido. Inténtalo más tarde.",
  invalid_url: "Usa un enlace https de una plataforma compatible.",
  url_required: "Falta el enlace.",
  title_too_short: "El título necesita al menos 5 caracteres.",
  comment_too_short: "El comentario necesita al menos 10 caracteres.",
  invalid_credentials: "Correo o contraseña incorrectos.",
  email_not_confirmed: "Confirma tu correo antes de entrar.",
  user_already_exists: "Ya existe una cuenta con ese correo.",
  same_password: "La contraseña nueva debe ser distinta de la actual.",
  weak_password: "La contraseña es demasiado débil.",
  over_email_send_rate_limit: "No pudimos enviar el correo por límite de envíos. Inténtalo más tarde.",
  "23514": "Revisa la longitud de los campos.",
};

export function errorMessage(e: { message: string; code?: string }) {
  return MESSAGES[e.code ?? ""] ?? MESSAGES[e.message] ?? "Algo salió mal. Inténtalo de nuevo.";
}
