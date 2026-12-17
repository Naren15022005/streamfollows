-- Pruebas de calibración de puntos (milésimas). Requiere la migración 20261216120000 aplicada.
-- Éxito = 'TESTS_OK' (la excepción revierte todo).
do $t$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); u uuid;
  c public.communities; bs public.posts; sh public.posts;
  n int; i int; retirada uuid; dpid uuid; pool uuid[] := array[]::uuid[];
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'pa@test.invalid', '{"username":"pts_a","privacy_version":"2026-12-14"}'),
    (b, 'pb@test.invalid', '{"username":"pts_b","privacy_version":"2026-12-14"}');
  delete from private.pending_accounts where user_id in (a, b);
  for i in 1..6 loop
    u := gen_random_uuid(); pool := pool || u;
    insert into auth.users (id, email) values (u, 'pu' || i || '@test.invalid');
    delete from private.pending_accounts where user_id = u;
  end loop;

  -- publicar: 3000 por publicación, tope de 3 al día
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  c := public.create_community('Puntos pública', '', null, 'public');
  for i in 1..4 loop
    perform public.create_post(c.id, 'discussion', 'Publicación ' || i);
  end loop;
  select count(*), coalesce(sum(amount), 0) into n, i from public.point_ledger where user_id = a and reason = 'publish';
  assert n = 3, 'publicar: tope diario de 3 (n=' || n || ')';
  assert i = 9000, 'publicar: 3 pt cada una (sum=' || i || ')';

  -- retirar una publicación anula su punto
  perform set_config('role', 'postgres', true);
  select post_id into retirada from public.point_ledger where user_id = a and reason = 'publish' order by id limit 1;
  update public.posts set removed_at = now() where id = retirada;
  select coalesce(sum(amount), 0) into i from public.point_ledger where user_id = a and reason = 'publish';
  assert i = 6000, 'publicar: retirada anula punto (sum=' || i || ')';

  -- seguir: 1 pt, tope de 5 al día
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  assert public.toggle_membership(c.id), 'unirse';
  for i in 1..6 loop
    perform public.toggle_follow(pool[i]);
  end loop;
  select count(*), coalesce(sum(amount), 0) into n, i from public.point_ledger where user_id = b and reason = 'follow';
  assert n = 5, 'seguir: tope diario de 5 (n=' || n || ')';
  assert i = 5000, 'seguir: 1 pt cada uno (sum=' || i || ')';

  -- b comenta en una publicación de a (requisito del primer showcase) y publica su showcase
  select id into dpid from public.posts where author_id = a and removed_at is null limit 1;
  perform public.add_comment(dpid, 'comentario de prueba suficiente');
  bs := public.publish_showcase(c.id, 'Canal de B', 'https://kick.com/b');

  -- ver publicación completa: 0,1 pt a a (que no es el autor), una vez por publicación
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform public.open_post(bs.id);
  perform public.open_post(bs.id);
  select count(*), coalesce(sum(amount), 0) into n, i from public.point_ledger where user_id = a and reason = 'open';
  assert n = 1 and i = 100, 'ver: 0,1 pt una vez (n=' || n || ', sum=' || i || ')';

  -- apoyo: 1 pt al apoyante; la apertura debe tener al menos 18 s
  perform set_config('role', 'postgres', true);
  update public.link_opens set opened_at = now() - interval '1 minute' where user_id = a and post_id = bs.id;
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  assert public.toggle_support(bs.id), 'apoyar';
  select coalesce(sum(amount), 0) into i from public.point_ledger where user_id = a and reason = 'support';
  assert i = 1000, 'apoyo: 1 pt (sum=' || i || ')';

  -- boost: 50000 milésimas; sin saldo suficiente se rechaza
  perform set_config('role', 'postgres', true);
  insert into public.point_ledger (user_id, amount, reason) values (a, 50000, 'support');
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform public.add_comment(bs.id, 'comentario de prueba suficiente');
  sh := public.publish_showcase(c.id, 'Canal de prueba', 'https://kick.com/prueba');
  i := (select coalesce(sum(amount), 0) from public.point_ledger where user_id = a);
  perform public.boost_post(sh.id);
  assert (select amount from public.point_ledger where user_id = a and reason = 'boost') = -50000, 'boost: cuesta 50000';
  assert (select coalesce(sum(amount), 0) from public.point_ledger where user_id = a) = i - 50000, 'boost: resta 50 pt';
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  begin perform public.boost_post(bs.id); assert false, 'boost sin saldo';
  exception when raise_exception then assert sqlerrm = 'not_enough_points', sqlerrm; end;

  raise exception 'TESTS_OK';
end $t$;
