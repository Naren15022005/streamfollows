-- Calibración de puntos (propuesta §4). Unidad: milésimas (amount sigue entero; 1000 = 1 punto).
-- Apoyo 1 pt (tope 20/día), seguir 1 pt (5/día), ver publicación 0,1 pt (50/día), publicar 3 pt (3/día).
-- Boost: 50 pt = 50000 milésimas. Caducidad a 90 días: fuera de esta migración.

alter table public.point_ledger drop constraint point_ledger_reason_check;
alter table public.point_ledger add constraint point_ledger_reason_check
  check (reason in ('support', 'round', 'follow', 'boost', 'open', 'publish'));

-- Una sola función decide cantidad, tope diario por acción y deduplicación.
create or replace function private.award(p_user uuid, p_target uuid, p_reason text, p_post uuid default null, p_entry uuid default null)
returns void language plpgsql security definer set search_path = '' as
$$ declare
  v_bucket text := case when p_reason = 'round' then 'support' else p_reason end;
  v_amount int;
  v_cap int;
begin
  if p_reason not in ('support', 'round', 'follow', 'open', 'publish') then return; end if;
  if p_reason = 'publish' then
    if p_target is distinct from p_user then return; end if;
  elsif p_target is null or p_target = p_user then
    return;
  end if;

  v_amount := case v_bucket when 'support' then 1000 when 'follow' then 1000 when 'open' then 100 when 'publish' then 3000 end;
  v_cap := case v_bucket when 'support' then 20 when 'follow' then 5 when 'open' then 50 when 'publish' then 3 end;

  if (select count(*) from public.point_ledger
        where user_id = p_user and reason <> 'boost' and created_at > now() - interval '24 hours'
          and (case when reason = 'round' then 'support' else reason end) = v_bucket) >= v_cap then
    return;
  end if;

  if p_reason = 'open' then
    if exists (select 1 from public.point_ledger where user_id = p_user and post_id = p_post and reason = 'open') then return; end if;
  elsif p_reason <> 'publish' then
    if exists (select 1 from public.point_ledger where user_id = p_user and target_id = p_target
          and created_at > now() - interval '30 days'
          and (case when reason = 'round' then 'support' else reason end) = v_bucket) then
      return;
    end if;
  end if;

  insert into public.point_ledger (user_id, amount, reason, post_id, entry_id, target_id)
  values (p_user, v_amount, p_reason, p_post, p_entry, p_target) on conflict do nothing;
end $$;

-- Publicar: solo publicaciones no retiradas; si se retiran, se anula su punto.
create or replace function private.on_publish_points() returns trigger
language plpgsql security definer set search_path = '' as
$$ begin
  if tg_op = 'INSERT' then
    if new.removed_at is null then
      perform private.award(new.author_id, new.author_id, 'publish', new.id);
    end if;
  elsif old.removed_at is null and new.removed_at is not null then
    delete from public.point_ledger where reason = 'publish' and post_id = new.id;
  end if;
  return null;
end $$;

drop trigger if exists publish_points on public.posts;
create trigger publish_points after insert or update of removed_at on public.posts
  for each row execute function private.on_publish_points();

-- Ver publicación completa: 0,1 pt al abrirla (una vez por publicación).
create or replace function public.open_post(p_post uuid)
returns void language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user(); c uuid; author uuid;
begin
  select community_id, author_id into c, author from public.posts where id = p_post and removed_at is null;
  if c is null or not private.can_read(c) then raise exception 'not_found'; end if;
  insert into public.link_opens (user_id, post_id) values (uid, p_post) on conflict do nothing;
  perform private.award(uid, author, 'open', p_post);
end $$;

-- Boost: cuesta 50 pt (50000 milésimas).
create or replace function public.boost_post(p_post uuid)
returns timestamp with time zone language plpgsql security definer set search_path to '' as
$$ declare uid uuid := private.require_user(); p public.posts; until timestamptz := now() + interval '24 hours';
begin
  select * into p from public.posts where id = p_post and removed_at is null and kind <> 'discussion';
  if p.id is null or not exists (select 1 from public.communities where id = p.community_id and visibility = 'public') then
    raise exception 'not_found';
  end if;
  if p.author_id <> uid then raise exception 'forbidden'; end if;
  if exists (select 1 from public.boosts where user_id = uid and ends_at > now()) then raise exception 'boost_active'; end if;
  if (select coalesce(sum(amount), 0) from public.point_ledger where user_id = uid) < 50000 then
    raise exception 'not_enough_points';
  end if;
  insert into public.point_ledger (user_id, amount, reason, post_id) values (uid, -50000, 'boost', p_post);
  insert into public.boosts (post_id, user_id, ends_at) values (p_post, uid, until);
  return until;
end $$;
