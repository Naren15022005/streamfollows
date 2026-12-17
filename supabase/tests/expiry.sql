-- Pruebas de caducidad FIFO (90 días). Requiere la migración 20261216130000 aplicada.
-- Éxito = 'TESTS_OK' (la excepción revierte todo).
do $t$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); r int;
begin
  insert into auth.users (id, email) values (a, 'ea@test.invalid'), (b, 'eb@test.invalid');
  delete from private.pending_accounts where user_id in (a, b);

  -- historial: 1000 (100 días), 2000 (95 días), 500 (10 días), gasto de 2500 (5 días)
  -- FIFO: el gasto consume 1000 del lote de 100 días y 1500 del de 95 días.
  -- Quedan 500 del lote de 95 días (vencido) y 500 del de 10 días.
  insert into public.point_ledger (user_id, amount, reason, created_at) values
    (a, 1000, 'support', now() - interval '100 days'),
    (a, 2000, 'support', now() - interval '95 days'),
    (a, 500, 'follow', now() - interval '10 days'),
    (a, -2500, 'boost', now() - interval '5 days');

  r := private.expire_points(a);
  assert r = 500, 'caducidad: 500 (r=' || r || ')';
  assert (select amount from public.point_ledger where user_id = a and reason = 'expire') = -500, 'expire: monto -500';
  assert (select coalesce(sum(amount), 0) from public.point_ledger where user_id = a) = 500, 'saldo tras caducar = 500';

  -- segunda pasada: nada nuevo que caducar
  r := private.expire_points(a);
  assert r = 0, 'segunda pasada no caduca nada (r=' || r || ')';
  assert (select count(*) from public.point_ledger where user_id = a and reason = 'expire') = 1, 'una sola fila expire';

  -- usuario sin lotes vencidos: no se toca
  insert into public.point_ledger (user_id, amount, reason, created_at) values (b, 300, 'follow', now() - interval '1 day');
  r := private.expire_points(b);
  assert r = 0, 'b sin caducidad';
  assert (select count(*) from public.point_ledger where user_id = b) = 1, 'b sin filas nuevas';

  -- permisos: la función no es ejecutable por sesiones de usuario
  assert not has_function_privilege('authenticated', 'private.expire_points(uuid)', 'execute'), 'authenticated no ejecuta';
  assert not has_function_privilege('anon', 'private.expire_points(uuid)', 'execute'), 'anon no ejecuta';

  raise exception 'TESTS_OK';
end $t$;
