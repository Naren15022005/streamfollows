-- Pruebas de seguridad (auditoría 2026-12-14). Éxito = 'TESTS_OK' (la excepción revierte todo).
do $t$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); x uuid := gen_random_uuid();
  c public.communities; other public.communities; p public.posts; cm public.comments;
  n int; v_code text;

begin
  insert into auth.users (id, email, raw_user_meta_data) values
    (a, 'a@test.invalid', '{"username":"sec_a","privacy_version":"2026-12-14"}'),
    (b, 'b@test.invalid', '{"username":"sec_b","privacy_version":"2026-12-14"}'),
    (x, 'x@test.invalid', '{"username":"sec_x","privacy_version":"2026-12-14"}');
  -- cuentas nuevas quedan pendientes de aprobación; el test las aprueba como admin_approve_user
  delete from private.pending_accounts where user_id in (a, b, x);

  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  c := public.create_community('Privada segura', '', null, 'private');
  p := public.create_post(c.id, 'discussion', 'Secreto del grupo');
  cm := public.add_comment(p.id, 'comentario privado');
  v_code := public.create_invite(c.id);

  -- un tercero no ve ni reporta contenido privado, y no modera
  perform set_config('request.jwt.claims', json_build_object('sub', x, 'role', 'authenticated')::text, true);
  select count(*) into n from public.memberships where community_id = c.id; assert n = 0, 'miembros privados';
  select count(*) into n from public.comments where id = cm.id; assert n = 0, 'comentario privado';
  begin perform public.report_content('curioseo', p.id); assert false, 'reporte privado';
  exception when raise_exception then assert sqlerrm = 'not_member', sqlerrm; end;
  begin perform public.remove_post(p.id); assert false, 'borrado ajeno';
  exception when raise_exception then assert sqlerrm = 'forbidden', sqlerrm; end;
  other := public.create_community('Otra comunidad');
  begin perform public.ban_member(c.id, a); assert false, 'ban desde otra comunidad';
  exception when raise_exception then assert sqlerrm = 'not_member', sqlerrm; end;
  -- columnas protegidas
  begin update public.profiles set id = gen_random_uuid() where id = x; assert false, 'cambiar id';
  exception when insufficient_privilege then null; end;
  begin insert into public.linked_accounts (platform, handle, url, verified)
    values ('kick', 'x', 'https://kick.com/x', true); assert false, 'autoverificacion';
  exception when insufficient_privilege then null; end;

  -- miembro normal: sin reportes ajenos, sin duplicados
  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  perform public.join_with_invite(v_code);
  perform public.report_content('no corresponde', p.id);
  begin perform public.report_content('otra vez', p.id); assert false, 'reporte duplicado';
  exception when raise_exception then assert sqlerrm = 'already_reported', sqlerrm; end;
  select count(*) into n from public.reports; assert n = 0, 'miembro ve reportes';
  begin perform public.create_invite(c.id); assert false, 'invitar sin permiso';
  exception when raise_exception then assert sqlerrm = 'forbidden', sqlerrm; end;
  perform public.add_comment(p.id, 'hola a todos');

-- invitaciones agotadas, vencidas e inexistentes
  perform set_config('role', 'postgres', true);
  update public.community_invites set max_uses = uses where code = v_code;
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', x, 'role', 'authenticated')::text, true);
  begin perform public.join_with_invite(v_code); assert false, 'invitacion agotada';
  exception when raise_exception then assert sqlerrm = 'invalid_invite', sqlerrm; end;
  perform set_config('role', 'postgres', true);
  update public.community_invites set max_uses = 50, expires_at = now() - interval '1 minute' where code = v_code;
  perform set_config('role', 'authenticated', true);
  begin perform public.join_with_invite(v_code); assert false, 'invitacion vencida';
  exception when raise_exception then assert sqlerrm = 'invalid_invite', sqlerrm; end;
  begin perform public.join_with_invite('no-existe'); assert false, 'invitacion inexistente';
  exception when raise_exception then assert sqlerrm = 'invalid_invite', sqlerrm; end;

  -- límite de comunidades por día (x ya creó una)
  perform public.create_community('Limite dos');
  perform public.create_community('Limite tres');
  begin perform public.create_community('Limite cuatro'); assert false, 'limite';
  exception when raise_exception then assert sqlerrm = 'rate_limited', sqlerrm; end;

  -- borrado de cuenta: la propiedad pasa a otro miembro y sus datos desaparecen
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  begin perform public.delete_my_account('otro'); assert false, 'sin confirmar';
  exception when raise_exception then assert sqlerrm = 'confirmation_required', sqlerrm; end;
  perform public.delete_my_account('sec_a');
  perform set_config('role', 'postgres', true);
  assert not exists (select 1 from auth.users where id = a), 'usuario sigue';
  assert (select role from public.memberships where community_id = c.id and user_id = b) = 'owner', 'heredero';
  assert (select member_count from public.communities where id = c.id) = 1, 'contador';
  assert not exists (select 1 from public.posts where author_id = a), 'posts';
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', x, 'role', 'authenticated')::text, true);
  perform public.delete_my_account('SEC_X');
  perform set_config('role', 'postgres', true);
  assert not exists (select 1 from public.communities where id = other.id), 'comunidad sin miembros';

  -- sin sesión
  perform set_config('role', 'anon', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  select count(*) into n from public.posts where community_id = c.id; assert n = 0, 'anon posts privados';
  select count(*) into n from public.memberships where community_id = c.id; assert n = 0, 'anon miembros privados';
  begin perform public.is_admin(); assert false, 'anon is_admin';
  exception when insufficient_privilege then null; end;
  begin perform public.delete_my_account('x'); assert false, 'anon borra';
  exception when insufficient_privilege then null; end;

  raise exception 'TESTS_OK';
end $t$;
