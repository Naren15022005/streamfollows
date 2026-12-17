# Deuda: migraciones aplicadas en remoto sin archivo en el repo

Estado al 2026-12-16. El proyecto Supabase `rzqdjcfoxuhxdqcpfmpf` tiene 30 migraciones aplicadas. El repo tiene 8 en `supabase/migrations/`: las 6 originales y, desde esta revisión, `20261214153722_enforce_open_and_consent` y `20261215065359_admin_mfa`, traídas con su SQL exacto.

Las 22 siguientes están aplicadas en remoto pero no tienen archivo en el repo. Sin ellas no se puede reconstruir el esquema desde git. Las fechas salen del timestamp de la versión (UTC).

| Versión | Nombre | Fecha (UTC) |
|---|---|---|
| 20261214151545 | trust_and_safety | 2026-12-14 15:15:45 |
| 20261214152611 | alerts_and_points | 2026-12-14 15:26:11 |
| 20261214160052 | points_rules | 2026-12-14 16:00:52 |
| 20261214160709 | admin_approval | 2026-12-14 16:07:09 |
| 20261214171908 | whatsapp_recovery | 2026-12-14 17:19:08 |
| 20261214173242 | temp_password_must_change | 2026-12-14 17:32:42 |
| 20261214173731 | audience_tags | 2026-12-14 17:37:31 |
| 20261214174146 | social_space | 2026-12-14 17:41:46 |
| 20261214174328 | private_supports | 2026-12-14 17:43:28 |
| 20261214182513 | direct_messages | 2026-12-14 18:25:13 |
| 20261214182800 | dm_reports | 2026-12-14 18:28:00 |
| 20261214185640 | temp_password_expiry | 2026-12-14 18:56:40 |
| 20261214185951 | remove_whatsapp | 2026-12-14 18:59:51 |
| 20261214190159 | background_alerts | 2026-12-14 19:01:59 |
| 20261214191051 | media_feed_activity | 2026-12-14 19:10:51 |
| 20261214193525 | my_stats | 2026-12-14 19:35:25 |
| 20261214212555 | client_errors | 2026-12-14 21:25:55 |
| 20261214212616 | admin_actions_actor_index | 2026-12-14 21:26:16 |
| 20261214213128 | support_requests | 2026-12-14 21:31:28 |
| 20261215000252 | feed_rotation | 2026-12-15 00:02:52 |
| 20261215003725 | interest_tags | 2026-12-15 00:37:25 |
| 20261215121601 | signup_cap | 2026-12-15 12:16:01 |

## Cómo saldar la deuda
Extraer el SQL de cada versión desde `supabase_migrations.schema_migrations` (columna `statements`) con SELECT, igual que se hizo con `admin_mfa` y `enforce_open_and_consent`. Guardar cada una como `supabase/migrations/<versión>_<nombre>.sql`, con el orden de la tabla. Verificar contra `pg_get_functiondef` y `pg_trigger` del remoto.
