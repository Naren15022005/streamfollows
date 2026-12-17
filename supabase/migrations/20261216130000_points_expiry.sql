-- Caducidad de puntos a 90 días, criterio FIFO. No cambia datos existentes.
-- Los gastos (boost y expire) consumen primero lo más antiguo. Lo ganado hace más de 90 días
-- y no consumido se registra como 'expire' con monto negativo.
-- El job diario (pg_cron) NO se programa aquí; se propone aparte: select cron.schedule(...,'select private.expire_points()').

alter table public.point_ledger drop constraint point_ledger_reason_check;
alter table public.point_ledger add constraint point_ledger_reason_check
  check (reason in ('support', 'round', 'follow', 'boost', 'open', 'publish', 'expire'));

-- p_user nulo: procesa todos los usuarios con lotes vencidos. Devuelve las unidades caducadas.
create or replace function private.expire_points(p_user uuid default null)
returns int language plpgsql security definer set search_path = '' as
$$ declare
  u uuid;
  ev record;
  lot_rem int[];
  lot_at timestamptz[];
  k int;
  need int;
  take int;
  expirable int;
  total int := 0;
begin
  for u in
    select distinct user_id from public.point_ledger
    where amount > 0 and created_at <= now() - interval '90 days' and (p_user is null or user_id = p_user)
  loop
    lot_rem := '{}';
    lot_at := '{}';
    -- reproduce el historial en orden cronológico: los lotes son las ganancias; los gastos consumen FIFO
    for ev in select amount, created_at from public.point_ledger where user_id = u order by created_at, id loop
      if ev.amount > 0 then
        lot_rem := lot_rem || ev.amount;
        lot_at := lot_at || ev.created_at;
      else
        need := -ev.amount;
        for k in 1 .. coalesce(array_length(lot_rem, 1), 0) loop
          exit when need = 0;
          take := least(lot_rem[k], need);
          lot_rem[k] := lot_rem[k] - take;
          need := need - take;
        end loop;
      end if;
    end loop;

    -- lo que queda de lotes con más de 90 días caduca
    select coalesce(sum(lot_rem[s]), 0) into expirable
      from generate_subscripts(lot_rem, 1) s
      where lot_at[s] <= now() - interval '90 days';

    if expirable > 0 then
      insert into public.point_ledger (user_id, amount, reason) values (u, -expirable, 'expire');
      total := total + expirable;
    end if;
  end loop;
  return total;
end $$;

revoke all on function private.expire_points(uuid) from public, anon, authenticated;
