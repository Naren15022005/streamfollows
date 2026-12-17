-- Pruebas de reglas. Termina siempre con excepción para revertir todo: éxito = 'TESTS_OK'.
do $t$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid();
  c public.communities; p public.posts; r public.support_rounds; e public.round_entries;
  n int; code text;
begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'a@test.invalid', '{"username":"ana_test","privacy_version":"2026-12-14"}'), (b, 'b@test.invalid', '{}');
  -- cuentas nuevas quedan pendientes de aprobación; el test las aprueba como admin_approve_user
  delete from private.pending_accounts where user_id in (a, b);
  assert (select count(*) from public.profiles where id in (a, b)) = 2, 'perfiles';

  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  c := public.create_community('prueba-reglas', 'Prueba', null, 'private');
  assert c.member_count = 1, 'member_count';
  p := public.create_post(c.id, 'discussion', 'Hola a todos');
  r := public.create_round(c.id, 'Ronda uno', 24);
  code := public.create_invite(c.id);
  insert into public.linked_accounts (platform, handle, url) values ('twitch', 'ana', 'https://twitch.tv/ana');

  -- usuario ajeno: no ve la comunidad privada ni puede unirse sin invitación
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  select count(*) into n from public.communities where id = c.id; assert n = 0, 'privada visible';
  select count(*) into n from public.posts where community_id = c.id; assert n = 0, 'posts privados visibles';
  begin perform public.join_community(c.id); assert false, 'join privada';
  exception when raise_exception then assert sqlerrm = 'not_found', sqlerrm; end;
  begin insert into public.posts (community_id, author_id, title) values (c.id, b, 'directo'); assert false, 'insert directo';
  exception when insufficient_privilege then null; end;

  perform public.join_with_invite(code);
  begin perform public.create_post(c.id, 'showcase', 'Mi canal', '', 'https://youtube.com/@x'); assert false, 'comment_first';
  exception when raise_exception then assert sqlerrm = 'comment_first', sqlerrm; end;
  perform public.add_comment(p.id, 'Buen aporte');
  begin perform public.create_post(c.id, 'showcase', 'Falso', '', 'https://youtube.com@evil.com/x'); assert false, 'url';
  exception when raise_exception then assert sqlerrm = 'invalid_url', sqlerrm; end;
  perform public.create_post(c.id, 'showcase', 'Mi canal', '', 'https://youtube.com/@x');
  perform public.create_post(c.id, 'showcase', 'Mi twitch', '', 'https://www.twitch.tv/x');
  begin perform public.create_post(c.id, 'showcase', 'Tercero', '', 'https://kick.com/x'); assert false, 'limite';
  exception when raise_exception then assert sqlerrm = 'daily_limit', sqlerrm; end;
  begin perform public.create_round(c.id, 'No puedo', 1); assert false, 'ronda sin permiso';
  exception when raise_exception then assert sqlerrm = 'forbidden', sqlerrm; end;

  e := public.submit_entry(r.id, 'https://open.spotify.com/artist/1');
  assert e.platform = 'spotify', 'plataforma';
  begin perform public.set_support(e.id); assert false, 'auto apoyo';
  exception when raise_exception then assert sqlerrm = 'own_entry', sqlerrm; end;

  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  perform public.set_support(e.id); perform public.set_support(e.id);
  assert (select support_count from public.round_entries where id = e.id) = 1, 'apoyo duplicado';
  assert (select comment_count from public.posts where id = p.id) = 1, 'comment_count';
  perform public.ban_member(c.id, b, 'prueba');

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  begin perform public.join_with_invite(code); assert false, 'baneado';
  exception when raise_exception then assert sqlerrm = 'banned', sqlerrm; end;

  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  select count(*) into n from public.communities where id = c.id; assert n = 0, 'anon ve privada';
  begin perform public.join_community(c.id); assert false, 'anon rpc';
  exception when insufficient_privilege then null; end;

  raise exception 'TESTS_OK';
end $t$;
