-- Pruebas del contrato del demo. Éxito = 'TESTS_OK' (la excepción revierte todo).
do $t$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid();
  c public.communities; p public.posts;
begin
  insert into auth.users (id, email) values (a, 'a@test.invalid'), (b, 'b@test.invalid');
  -- cuentas nuevas quedan pendientes de aprobación; el test las aprueba como admin_approve_user
  delete from private.pending_accounts where user_id in (a, b);
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  c := public.create_community('Música Indie Latina');
  assert c.slug like 'musica-indie-latina%', c.slug;
  p := public.publish_showcase(c.id, 'Mi canal nuevo', 'https://youtu.be/abc');
  begin perform public.toggle_support(p.id); assert false, 'auto apoyo';
  exception when raise_exception then assert sqlerrm = 'own_entry', sqlerrm; end;

  perform set_config('request.jwt.claims', json_build_object('sub', b, 'role', 'authenticated')::text, true);
  assert public.toggle_membership(c.id), 'unirse';
  begin perform public.publish_showcase(c.id, 'Mi directo', 'https://kick.com/b'); assert false, 'comment_first';
  exception when raise_exception then assert sqlerrm = 'comment_first', sqlerrm; end;
  begin perform public.add_comment(p.id, 'corto'); assert false, 'comentario corto';
  exception when raise_exception then assert sqlerrm = 'comment_too_short', sqlerrm; end;
  perform public.add_comment(p.id, 'Muy buen contenido, sigue así');
  perform public.publish_showcase(c.id, 'Mi directo', 'https://kick.com/b');
  -- el apoyo exige una apertura del enlace al menos 18 s antes (guard_support_open).
  -- En una transacción now() no avanza, así que el fixture registra una apertura de hace 1 minuto.
  perform set_config('role', 'postgres', true);
  insert into public.link_opens (user_id, post_id, opened_at) values (b, p.id, now() - interval '1 minute');
  perform set_config('role', 'authenticated', true);
  assert public.toggle_support(p.id), 'apoyar';
  assert (select support_count from public.posts where id = p.id) = 1, 'contador';
  assert not public.toggle_support(p.id), 'quitar apoyo';
  assert (select support_count from public.posts where id = p.id) = 0, 'contador 0';
  assert not public.toggle_membership(c.id), 'salir';

  raise exception 'TESTS_OK';
end $t$;
