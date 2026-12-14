-- Datos de ejemplo del demo. Se identifican por el dominio @demo.streamfollows.invalid
-- Borrar antes de abrir al público con demo_cleanup.sql. La cuenta para entrar se crea aparte.
do $seed$
declare
  people text[][] := array[
    ['camila_beats','Camila Ríos'], ['mateo_plays','Mateo Vargas'], ['luna_vlogs','Luna Herrera'],
    ['santi_live','Santiago Mora'], ['vale_arte','Valentina Cruz'], ['nico_fit','Nicolás Peña']];
  comms text[][] := array[
    ['musica-independiente','Música independiente','Artistas y bandas que publican por su cuenta.',
     E'Comparte solo tu propio trabajo\nEscucha antes de opinar\nSin spam ni enlaces repetidos'],
    ['streamers-en-crecimiento','Streamers en crecimiento','Canales pequeños de Twitch y Kick que se acompañan.',
     E'Sé respetuoso en los directos ajenos\nDa feedback concreto\nNada de bots'],
    ['creadores-de-video','Creadores de video','YouTube, TikTok e Instagram: ideas, edición y apoyo.',
     E'Comenta con criterio\nNo copies contenido\nUn enlace por publicación'],
    ['vida-fitness','Vida fitness','Rutinas, progreso y motivación entre creadores de deporte.',
     E'Sin consejos médicos peligrosos\nRespeta el proceso de cada persona']];
  -- comunidad, autor, plataforma, título, url, horas atrás
  shows text[][] := array[
    ['1','1','spotify','Mi nuevo sencillo ya está disponible','https://open.spotify.com/track/ejemplo-sf-1','5'],
    ['1','5','youtube','Sesión acústica grabada en casa','https://www.youtube.com/watch?v=ejemplo-sf-2','28'],
    ['1','3','instagram','Adelanto de la portada del disco','https://www.instagram.com/p/ejemplo-sf-3','70'],
    ['2','2','twitch','Maratón de juegos retro este viernes','https://www.twitch.tv/ejemplo_sf_4','3'],
    ['2','4','kick','Primer directo con cámara nueva','https://kick.com/ejemplo-sf-5','20'],
    ['2','6','youtube','Resumen de mis mejores jugadas','https://youtu.be/ejemplo-sf-6','52'],
    ['3','3','tiktok','Tres trucos de edición en un minuto','https://www.tiktok.com/@ejemplo_sf/video/7','9'],
    ['3','1','youtube','Cómo ilumino mis videos con poco presupuesto','https://www.youtube.com/watch?v=ejemplo-sf-8','44'],
    ['3','5','instagram','Proceso de una ilustración en reel','https://www.instagram.com/reel/ejemplo-sf-9','95'],
    ['4','6','youtube','Rutina completa de 20 minutos sin equipo','https://www.youtube.com/watch?v=ejemplo-sf-10','12'],
    ['4','4','facebook','Reto de 30 días: semana uno','https://www.facebook.com/ejemplo.sf/posts/11','36'],
    ['4','2','tiktok','Errores comunes al empezar en el gimnasio','https://www.tiktok.com/@ejemplo_sf/video/12','120']];
  remarks text[] := array['Me gustó mucho, sigue así', 'Buen ritmo, se nota el trabajo',
    'La idea es muy clara, felicidades', 'Probaría mejorar un poco el audio'];
  uids uuid[] := '{}'; cids uuid[] := '{}';
  uid uuid; cid uuid; pid uuid; i int; j int; n int; author int; t timestamptz;
begin
  if exists (select 1 from auth.users where email like '%@demo.streamfollows.invalid') then
    raise exception 'Los datos de demo ya existen';
  end if;
  for i in 1..array_length(people, 1) loop
    uid := gen_random_uuid();
    insert into auth.users (id, email, raw_user_meta_data)
    values (uid, people[i][1] || '@demo.streamfollows.invalid',
            jsonb_build_object('username', people[i][1], 'display_name', people[i][2]));
    update public.profiles set bio = 'Perfil de ejemplo para el demo.' where id = uid;
    uids := uids || uid;
  end loop;

  for i in 1..array_length(comms, 1) loop
    insert into public.communities (slug, name, description, rules, created_by, created_at)
    values (comms[i][1], comms[i][2], comms[i][3] || ' (Datos de ejemplo)', comms[i][4], uids[i],
            now() - interval '10 days')
    returning id into cid;
    cids := cids || cid;
    insert into public.memberships (community_id, user_id, role) values (cid, uids[i], 'owner');
    insert into public.memberships (community_id, user_id)
    select cid, u from unnest(uids) u where u <> uids[i];
  end loop;

  for i in 1..array_length(shows, 1) loop
    author := shows[i][2]::int;
    t := now() - make_interval(hours => shows[i][6]::int);
    insert into public.posts (community_id, author_id, kind, title, url, platform, created_at)
    values (cids[shows[i][1]::int], uids[author], 'showcase', shows[i][4], shows[i][5],
            shows[i][3]::public.platform, t)
    returning id into pid;
    -- apoyos y comentarios de otras personas, nunca del autor
    n := 0;
    for j in 1..array_length(uids, 1) loop
      continue when j = author;
      n := n + 1;
      if n <= 1 + (i % 4) then
        insert into public.post_supports (post_id, user_id, created_at) values (pid, uids[j], t + interval '1 hour');
      end if;
      if n <= i % 3 then
        insert into public.comments (post_id, author_id, body, created_at)
        values (pid, uids[j], remarks[1 + ((i + n) % 4)], t + make_interval(mins => 20 * n));
      end if;
    end loop;
  end loop;
end $seed$;
