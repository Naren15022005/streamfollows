# Seguridad

Estado tras la auditoría del 2026-12-14.

## Resuelto
- `is_admin()` sin acceso anónimo.
- Límites sin condiciones de carrera (bloqueo por usuario); límites de invitaciones y reportes.
- Borrado de cuenta y datos (`delete_my_account`), con traspaso de comunidades.
- Pruebas: `supabase/tests/security.sql` (privacidad, columnas protegidas, invitaciones, permisos).

## Decisiones
- Las funciones `SECURITY DEFINER` ejecutables con sesión son intencionales: son la única vía de escritura y cada una valida permisos. El aviso del linter se acepta.
- Perfiles, y miembros de comunidades públicas, son visibles sin sesión. Lo privado no.

## Pendiente
- Protección de contraseñas filtradas: requiere plan Pro de Supabase.
- Staging: el plan gratuito ya usa sus 2 proyectos activos.
- Revisión del texto legal de /privacidad (Ley 1581 de 2012) antes de abrir al público.
- Límite de peticiones global en la API (hoy es por instancia).
