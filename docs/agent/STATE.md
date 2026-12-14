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
- `apps/api`: NestJS con auth, perfiles, comunidades, publicaciones, rondas y moderación. Sin desplegar.

## Reparto entre sesiones
Mismo árbol y rama. Frontend: `apps/web/`. Backend: `apps/api/`, `supabase/`, `docs/`. Commit solo de rutas propias.

## Estado conocido
- La web aún usa mocks; falta conectar `store.ts`.
- Falta configurar Site URL de Auth en el panel de Supabase.
- El correo por defecto de Supabase limita mucho los envíos: definir SMTP o login con Google antes de lanzar.
- Pendiente: edad mínima, términos y privacidad.

## Siguiente paso
Conectar la web a Supabase y desplegar la API.
