-- Datos gamer de ejemplo, solo entre cuentas @demo.streamfollows.invalid (ejecutar después de demo.sql).
-- demo_cleanup.sql los elimina en cascada al borrar esas cuentas.
do $g$
declare
  uids uuid[]; cids uuid[]; gids smallint[];
  i int; n int;
  plats text[] := array['pc','pc','playstation','pc','mobile','xbox','pc'];
  times text[] := array['night','weekend','afternoon','night','night','morning','weekend'];
  ranks text[] := array['Oro','Plata','Platino','Diamante','Bronce','Oro','Platino'];
  lines text[] := array['¿Quién se apunta a una partida esta noche?', 'Yo entro en un rato',
    'Subí un video nuevo, se aceptan consejos', 'Muy bueno el último directo'];
begin
  select array_agg(p.id order by p.username) into uids
  from public.profiles p join auth.users u on u.id = p.id where u.email like '%@demo.streamfollows.invalid';
  if uids is null then raise exception 'Primero ejecuta demo.sql'; end if;
  if exists (select 1 from public.gamer_profiles where user_id = any(uids)) then
    raise exception 'Los datos gamer de demo ya existen';
  end if;
  select array_agg(id order by id) into gids from public.games;
  n := array_length(uids, 1);

  for i in 1..n loop
    insert into public.gamer_profiles (user_id, region, languages, play_times)
    values (uids[i], case when i % 3 = 0 then 'México' else 'Colombia' end, array['es'],
            array[times[1 + (i % 7)], 'weekend']::text[]);
    -- todos comparten el primer juego; el resto se reparte
    insert into public.user_games (user_id, game_id, platform, rank) values
      (uids[i], gids[1], plats[1 + (i % 7)], ranks[1 + (i % 7)]),
      (uids[i], gids[2 + (i % 4)], plats[1 + ((i + 2) % 7)], ranks[1 + ((i + 3) % 7)])
    on conflict do nothing;
    insert into public.follows (follower_id, followed_id) values
      (uids[i], uids[1 + (i % n)]), (uids[i], uids[1 + ((i + 1) % n)])
    on conflict do nothing;
  end loop;

  insert into public.lfg_posts (author_id, game_id, platform, title, details, slots, expires_at, created_at) values
    (uids[1], gids[1], 'pc', 'Busco dúo para clasificatorias', 'Con micrófono y buena actitud. (Ejemplo)', 1, now() + interval '5 days', now() - interval '2 hours'),
    (uids[2], gids[3], 'pc', 'Escuadrón para esta noche', 'Partidas relajadas. (Ejemplo)', 3, now() + interval '6 days', now() - interval '5 hours'),
    (uids[3], gids[4], 'pc', 'Servidor de supervivencia', 'Construimos entre todos. (Ejemplo)', 5, now() + interval '7 days', now() - interval '1 day'),
    (uids[4], gids[6], 'playstation', 'Equipo de tres para torneo', 'Entrenamos fines de semana. (Ejemplo)', 2, now() + interval '4 days', now() - interval '8 hours'),
    (uids[5], gids[9], 'mobile', 'Sala abierta por la tarde', 'Todos los niveles. (Ejemplo)', 3, now() + interval '3 days', now() - interval '30 minutes');

  select array_agg(id order by slug) into cids from public.communities where is_demo;
  for i in 1..coalesce(array_length(cids, 1), 0) loop
    insert into public.messages (community_id, author_id, body, created_at)
    select cids[i], m.user_id, lines[1 + ((m.pos + i) % 4)], now() - make_interval(mins => (40 - m.pos * 7)::int)
    from (select user_id, row_number() over (order by joined_at, user_id)::int as pos
          from public.memberships where community_id = cids[i] and user_id = any(uids)) m
    where m.pos <= 4;
  end loop;
end $g$;
