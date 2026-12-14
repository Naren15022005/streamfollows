# Estado

## Stack
Next.js + Tailwind · NestJS · PostgreSQL en Supabase. Ver DECISIONS.md.

## Correr / testear / buildear
- Web: en `apps/web/`, `npm run build` y `npm run lint`.
- API: en `apps/api/`, `npm test` y `npm run dev` (puerto 4000).
- Base: ejecutar `supabase/tests/*.sql`; éxito = error `TESTS_OK` (revierte todo).

## Módulos
- `apps/web`: demo publicado en https://streamfollows.vercel.app (sesión frontend).
- `supabase/`: esquema, RLS y RPC. Proyecto `rzqdjcfoxuhxdqcpfmpf` (us-east-1, plan gratuito).
- `apps/api`: NestJS con auth, perfiles, comunidades, publicaciones, rondas y moderación. Producción: https://streamfollows-api.vercel.app (`vercel deploy --prod` desde `apps/api`).

## Reparto entre sesiones
Mismo árbol y rama. Frontend: `apps/web/`. Backend: `apps/api/`, `supabase/`, `docs/`. Commit solo de rutas propias.

## Estado conocido
- La web usa Supabase con correo y contraseña (2724fb1, en producción).
- Pendiente en el panel: desactivar "Confirm email" o configurar SMTP, y fijar Site URL.
- Pendiente: recuperar contraseña en la web (la API ya expone `/auth/password/forgot`).
- Pendiente: edad mínima, términos y privacidad.

## Siguiente paso
Asignar la primera cuenta administradora y terminar las pantallas /admin. Luego, notificaciones. Borrar datos de ejemplo (`supabase/seed/demo_cleanup.sql`) antes de abrir al público.
