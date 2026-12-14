# Decisiones

## ADR-000 — Stack (2026-12-14)
- Contexto: red social muy relacional, con app móvil prevista.
- Decisión: Next.js + Tailwind (sin Bootstrap CSS); NestJS como monolito modular; PostgreSQL gestionado en Supabase, con su Auth, Storage y Realtime. Se descarta NoSQL como base principal.
- Consecuencia: dos despliegues (web y API). El chat podría migrar a otro almacén si el volumen lo exige.

## ADR-001 — Modelo de apoyo mutuo (2026-12-14)
- Contexto: se quiere apoyo por apoyo entre personas reales.
- Decisión: rondas de apoyo declaradas por los usuarios; sin bots, puntos canjeables ni verificación de follows por API.
- Consecuencia: queda riesgo de incumplir políticas externas (ver ../PRODUCTO.md).

## ADR-002 — Conocimiento en Markdown (2026-12-14)
- Contexto: se quiere un "cerebro" mantenible a medida que crezca el proyecto.
- Decisión: el conocimiento del proyecto vive en `docs/` (legible con Obsidian). Los datos de usuarios de la app viven en PostgreSQL, no en archivos.
- Consecuencia: la doc se actualiza en el mismo commit que el código.

## ADR-003 — Demo sin NestJS (2026-12-14)
- Contexto: se quiere publicar un demo pronto.
- Decisión: la web usa Supabase Auth, lee con RLS y escribe solo por funciones RPC. Las reglas viven en Postgres.
- Consecuencia: ajusta temporalmente "las reglas viven en la API". Al crear NestJS hay que decidir qué reglas se quedan en la base.

## ADR-004 — Autenticación (2026-12-14)
- Contexto: hacen falta registro, login y sesiones sin custodiar contraseñas.
- Decisión: Supabase Auth guarda credenciales y emite JWT; la API expone `/auth/*`, valida el token en un guard global y lo reenvía a la base.
- Consecuencia: rutas privadas por defecto; sin `service_role`. Las reglas siguen en Postgres para que web directa y API se comporten igual.

## ADR-005 — Administración de la plataforma (2026-12-14)
- Contexto: hace falta un panel para el responsable del sitio.
- Decisión: rol guardado en el esquema `private`, asignable solo por SQL; el panel usa funciones que comprueban el rol; la suspensión bloquea toda escritura.
- Consecuencia: ningún cliente puede concederse el rol.

## ADR-006 — Apoyo mutuo y red gamer en un solo sistema (2026-12-14)
- Contexto: el usuario quiere ambas líneas.
- Decisión: mismas cuentas y comunidades; rondas de apoyo y funciones gamer conviven. Chat y avisos con Supabase Realtime.
- Consecuencia: más superficie de moderación; el chat podrá migrar si el volumen lo exige.
