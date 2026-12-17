# API (demo: Supabase directo)

- URL: `https://rzqdjcfoxuhxdqcpfmpf.supabase.co`
- Clave pública: `sb_publishable_Pf7HzEknSFH88IQwH5YFCA_hVvLWFaT` (nunca usar `service_role` en clientes)
- Auth: correo y contraseña (`signUp` con `options.data.username` y `display_name`; `signInWithPassword`). El perfil se crea solo.
- Lectura: `select` sobre tablas, filtrado por RLS. Escritura: solo RPC.

## Lectura
| Tabla | Campos principales |
|---|---|
| profiles | id, username, display_name, bio, avatar_url |
| communities | id, slug, name, description, rules (texto), visibility, created_by, member_count, is_demo |
| memberships | community_id, user_id, role (`owner`/`mod`/`member`) |
| posts | id, community_id, author_id, kind, title, body, url, platform, support_count, comment_count |
| post_supports | post_id, user_id |
| comments | id, post_id, author_id, body |
| support_rounds · round_entries · support_marks | rondas (fuera del demo) |
| linked_accounts | insert/delete directo del propio usuario |

El perfil propio se edita con `update` (username, display_name, bio, avatar_url).

## RPC
| Función | Devuelve |
|---|---|
| create_community(p_name, p_description, p_slug?, p_visibility?) | comunidad |
| toggle_membership(p_community) | boolean |
| join_community(p_community) · leave_community(p_community) | — |
| create_invite(p_community) · join_with_invite(p_code) | código · id |
| create_post(p_community, p_kind, p_title, p_body?, p_url?) | publicación |
| publish_showcase(p_community, p_title, p_url) | publicación |
| toggle_support(p_post) | boolean |
| add_comment(p_post, p_body) | comentario |
| create_round(p_community, p_title, p_hours?) · submit_entry(p_round, p_url, p_note?) · set_support(p_entry, p_supported?) | ronda · entrada · — |
| report_content(p_reason, p_post?, p_comment?) | — |
| delete_my_account(p_confirm = nombre de usuario) | — |
| update_community(p_community, p_description?, p_rules?) (owner/mod) | comunidad |
| resolve_report(p_report) (owner/mod) | — |
| remove_post(p_post, p_reason?) · remove_comment(p_comment, p_reason?) | — |
| set_member_role(p_community, p_user, p_role) · ban_member(p_community, p_user, p_reason?) | — |

## Errores (`error.message`)
`auth_required` `not_member` `not_found` `banned` `forbidden` `owner_cannot_leave` `own_entry` `comment_first` `daily_limit` `rate_limited` `invalid_url` `url_required` `invalid_invite` `invalid_target` `suspended` `already_reported` `confirmation_required` `group_closed` `invalid_duration` `round_closed` `title_too_short` `comment_too_short`

Longitudes fuera de rango: código `23514`.

## Límites
- 2 showcases por comunidad cada 24 h; 3 comunidades creadas cada 24 h.
- Antes del primer showcase hay que comentar a otros, si ya hay publicaciones ajenas (dueño y mods exentos).
- Showcase: título de 5+ caracteres; comentario de 10+; no se comenta ni apoya lo propio.

## Administración
Solo cuentas en `private.admins` (se asignan por SQL). `is_admin()` indica si mostrar el panel.

| Función | Devuelve |
|---|---|
| admin_overview() | totales, últimos 7 días, serie de 14 días y plataformas |
| admin_users(p_search?, p_limit?, p_offset?) | usuarios con `total_count` |
| admin_communities(p_search?, p_limit?, p_offset?) | comunidades con `total_count` |
| admin_reports(p_open_only?, p_limit?, p_offset?) | reportes con contenido y autor |
| admin_activity(p_limit?) | acciones de administración y moderación |
| admin_suspend_user(p_user, p_suspended, p_reason?) | — |

Un administrador puede usar `remove_post`, `remove_comment` y `resolve_report` en cualquier comunidad. En la API: `/admin/*`.

## Seguridad
- `is_admin()` solo con sesión.
- Antes de `delete_my_account`, pedir de nuevo la contraseña (la API lo exige en `DELETE /auth/me`). El administrador no puede borrarse.
- Límites cada 24 h: 20 invitaciones y 20 reportes por usuario.

## Soporte
`send_support(p_kind, p_message, p_login?)` · `p_kind`: `access`, `security` u `other`; mensaje de 10 a 1000 caracteres.
- Ejecutable también sin sesión (`anon`): formulario para quien no puede entrar. Sin sesión, `access` exige `p_login`. Es intencional; no cambiar permisos sin revisar esta nota.
- Límites: sin sesión, 30 solicitudes por hora en total y 3 al día por `p_login`; con sesión, 5 al día por usuario.

## Red social y gamer
| Función | Devuelve |
|---|---|
| get_feed(p_tab, p_before?, p_limit?) — `for_you`, `following`, `communities` | publicaciones |
| toggle_follow(p_user) | boolean |
| mark_notifications_read() | — |
| save_gamer_profile(p_region, p_languages, p_play_times, p_looking) | perfil gamer |
| add_user_game(p_game, p_platform, p_rank?) · remove_user_game(p_game, p_platform) | — |
| match_players(p_game?, p_limit?) | jugadores con puntuación |
| create_lfg(p_game, p_platform, p_title, p_details?, p_slots?, p_hours?) | grupo |
| request_lfg(p_lfg, p_message?) · respond_lfg(p_lfg, p_user, p_accept) · close_lfg(p_lfg) | — |
| send_message(p_community, p_body) · remove_message(p_message) | mensaje · — |

Tablas: follows, games, gamer_profiles, user_games, lfg_posts, lfg_requests, messages, notifications. `messages` y `notifications` emiten por Realtime.
