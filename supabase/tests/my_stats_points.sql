-- Pruebas de my_stats: "spent" son solo boosts; las caducidades van en "expired".
-- Requiere las migraciones 20261216130000 (motivo 'expire') y 20261216140000 aplicadas.
-- Éxito = 'TESTS_OK' (la excepción revierte todo).
do $t$
declare
  a uuid := gen_random_uuid(); s jsonb;
begin
  insert into auth.users (id, email) values (a, 'ms@test.invalid');
  delete from private.pending_accounts where user_id = a;
  insert into public.point_ledger (user_id, amount, reason) values
    (a, 1000, 'support'), (a, -500, 'boost'), (a, -300, 'expire');

  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', a, 'role', 'authenticated')::text, true);
  s := public.my_stats(30, 'UTC');

  assert (s->'points'->>'spent')::int = 500, 'spent solo boosts (' || (s->'points'->>'spent') || ')';
  assert (s->'points'->>'expired')::int = 300, 'expired aparte (' || (s->'points'->>'expired') || ')';
  assert (s->'points'->>'earned')::int = 1000, 'earned (' || (s->'points'->>'earned') || ')';
  assert (s->'points'->>'balance')::int = 200, 'balance 200 (' || (s->'points'->>'balance') || ')';

  raise exception 'TESTS_OK';
end $t$;
