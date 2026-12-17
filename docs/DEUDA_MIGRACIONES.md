# Deuda: migraciones aplicadas en remoto sin archivo en el repo

Estado al 2026-12-16. El proyecto Supabase `rzqdjcfoxuhxdqcpfmpf` tiene 30 migraciones aplicadas. El repo tiene 8 en `supabase/migrations/`: las 6 originales y, desde esta revisión, `20261214153722_enforce_open_and_consent` y `20261215065359_admin_mfa`, traídas con su SQL exacto.

Las 22 siguientes estaban aplicadas en remoto sin archivo en el repo. **Extraídas** en la rama `extraccion-deuda-lote1`, en seis lotes (970618a, ec77454, f8da865, 4ae51b0, f35b2cf, c78eb88). Cada archivo se verificó por bytes y md5 del texto unido contra `supabase_migrations.schema_migrations`. Las fechas salen del timestamp de la versión (UTC).

| Versión | Nombre | Fecha (UTC) | Archivo | Bytes | md5 |
|---|---|---|---|---|---|
| 20261214151545 | trust_and_safety | 2026-12-14 15:15:45 | extraída | 14078 | 74e0760e83f6c6bbc80c089632d2b925 |
| 20261214152611 | alerts_and_points | 2026-12-14 15:26:11 | extraída | 8473 | 17386cf42db65b68e3e02b9926e546a2 |
| 20261214160052 | points_rules | 2026-12-14 16:00:52 | extraída | 3681 | 2ca418b7ab6f98badbb60b19ac1fe93f |
| 20261214160709 | admin_approval | 2026-12-14 16:07:09 | extraída | 3394 | 487936a807ab06ea50367c23bb3458f5 |
| 20261214171908 | whatsapp_recovery | 2026-12-14 17:19:08 | extraída | 4735 | 20c4241aefb67e830fd9f3c3b31f4bc0 |
| 20261214173242 | temp_password_must_change | 2026-12-14 17:32:42 | extraída | 3202 | aa0c093e1b5857a8ed5143d9deb54324 |
| 20261214173731 | audience_tags | 2026-12-14 17:37:31 | extraída | 2402 | 9a3926632451149cf372664da38e3b91 |
| 20261214174146 | social_space | 2026-12-14 17:41:46 | extraída | 6005 | f565520a12a4f81d3d4c07b3ee668a48 |
| 20261214174328 | private_supports | 2026-12-14 17:43:28 | extraída | 194 | dd552fdc98450e967e744cd5612b1a2b |
| 20261214182513 | direct_messages | 2026-12-14 18:25:13 | extraída | 6013 | 7b96b217a953ade521fcea328885d315 |
| 20261214182800 | dm_reports | 2026-12-14 18:28:00 | extraída | 7573 | 43e7547fa0d48d29f87422217d730756 |
| 20261214185640 | temp_password_expiry | 2026-12-14 18:56:40 | extraída | 1313 | 37aafef6a17b67778d8d3af49d4c5059 |
| 20261214185951 | remove_whatsapp | 2026-12-14 18:59:51 | extraída | 2013 | 5a9af05bb1c0a87051c79554cfe3b4da |
| 20261214190159 | background_alerts | 2026-12-14 19:01:59 | extraída | 3256 | 5ecfce3f004f08663dc2567c30e4c56f |
| 20261214191051 | media_feed_activity | 2026-12-14 19:10:51 | extraída | 10773 | 1d8fa6151ba41d75027bc0989fae923a |
| 20261214193525 | my_stats | 2026-12-14 19:35:25 | extraída | 5837 | 0591b1e893c61fcf313ba3d44c0a9703 |
| 20261214212555 | client_errors | 2026-12-14 21:25:55 | extraída | 2152 | c3aca90d201edfa8ceb6be3376b61917 |
| 20261214212616 | admin_actions_actor_index | 2026-12-14 21:26:16 | extraída | 76 | fea34d35aaebecce86b0837ddf9e9137 |
| 20261214213128 | support_requests | 2026-12-14 21:31:28 | extraída | 3809 | fe681a9548ba92c9aa07cece157c403f |
| 20261215000252 | feed_rotation | 2026-12-15 00:02:52 | extraída | 3103 | 065cf8719d48dd10d76308e623951988 |
| 20261215003725 | interest_tags | 2026-12-15 00:37:25 | extraída | 3134 | 7cfa3546425d47f42190ad7eda9cc631 |
| 20261215121601 | signup_cap | 2026-12-15 12:16:01 | extraída | 579 | fad16984f9bb587243e0c800fc0e9844 |

## Pendiente
- Replay completo en una base limpia: no verificado (no hay Postgres local). Hay que hacerlo en un proyecto de prueba antes de dar la deuda por saldada.

## Cómo saldar la deuda
Extraer el SQL de cada versión desde `supabase_migrations.schema_migrations` (columna `statements`) con SELECT, igual que se hizo con `admin_mfa` y `enforce_open_and_consent`. Guardar cada una como `supabase/migrations/<versión>_<nombre>.sql`, con el orden de la tabla. Verificar contra `pg_get_functiondef` y `pg_trigger` del remoto.
