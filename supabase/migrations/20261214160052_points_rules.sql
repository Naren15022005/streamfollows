alter table public.point_ledger
  add column target_id uuid references public.profiles(id) on delete set null,
  drop constraint point_ledger_reason_check,
  add constraint point_ledger_reason_check check (reason in ('support','round','follow','boost'));
create index on public.point_ledger (target_id);

update public.point_ledger l set target_id = p.author_id from public.posts p where l.reason = 'support' and p.id = l.post_id;
update public.point_ledger l set target_id = e.user_id from public.round_entries e where l.reason = 'round' and e.id = l.entry_id;

create function private.award(p_user uuid, p_target uuid, p_reason text, p_post uuid default null, p_entry uuid default null)
returns void language plpgsql security definer set search_path = '' as
$$ begin
  if p_target is null or p_target = p_user then return; end if;
  if (select count(*) from public.point_ledger where user_id = p_user and reason <> 'boost'
        and created_at > now() - interval '24 hours') >= 20 then return; end if;
  if exists (select 1 from public.point_ledger where user_id = p_user and target_id = p_target
        and created_at > now() - interval '30 days'
        and (case when reason = 'round' then 'support' else reason end)
          = (case when p_reason = 'round' then 'support' else p_reason end)) then return; end if;
  insert into public.point_ledger (user_id, amount, reason, post_id, entry_id, target_id)
  values (p_user, 1, p_reason, p_post, p_entry, p_target) on conflict do nothing;
end $$;
revoke execute on function private.award(uuid, uuid, text, uuid, uuid) from public;

create or replace function private.on_support_points() returns trigger language plpgsql security definer set search_path = '' as
$$ begin
  if tg_op = 'INSERT' then
    perform private.award(new.user_id, (select author_id from public.posts where id = new.post_id), 'support', new.post_id);
  elsif exists (select 1 from public.posts where id = old.post_id) then
    delete from public.point_ledger where user_id = old.user_id and post_id = old.post_id and reason = 'support';
  end if;
  return null;
end $$;

create or replace function private.on_mark_points() returns trigger language plpgsql security definer set search_path = '' as
$$ begin
  if tg_op = 'INSERT' then
    perform private.award(new.user_id, (select user_id from public.round_entries where id = new.entry_id), 'round', null, new.entry_id);
  elsif exists (select 1 from public.round_entries where id = old.entry_id) then
    delete from public.point_ledger where user_id = old.user_id and entry_id = old.entry_id and reason = 'round';
  end if;
  return null;
end $$;

create function private.on_follow_points() returns trigger language plpgsql security definer set search_path = '' as
$$ begin
  if tg_op = 'INSERT' then
    perform private.award(new.follower_id, new.followed_id, 'follow');
  elsif exists (select 1 from public.profiles where id = old.followed_id) then
    delete from public.point_ledger where user_id = old.follower_id and target_id = old.followed_id and reason = 'follow';
  end if;
  return null;
end $$;
create trigger award_points after insert or delete on public.follows for each row execute function private.on_follow_points();

create function public.my_post_opens() returns table (post_id uuid, opens bigint)
language sql stable security definer set search_path = '' as
$$ select o.post_id, count(*) from public.link_opens o join public.posts p on p.id = o.post_id
   where p.author_id = (select auth.uid()) and o.user_id <> p.author_id group by o.post_id $$;
revoke execute on function public.my_post_opens() from public, anon;
grant execute on function public.my_post_opens() to authenticated;