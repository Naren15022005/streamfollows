alter table public.notifications drop constraint notifications_kind_check,
  add constraint notifications_kind_check
    check (kind in ('comment','support','follow','lfg_request','lfg_accepted','platform_post'));

create table public.alert_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  platform_alerts boolean not null default true
);
create index on public.posts (platform, author_id) where platform is not null;
create index on public.linked_accounts (platform);

create function public.set_platform_alerts(p_enabled boolean) returns void language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user();
begin
  insert into public.alert_settings (user_id, platform_alerts) values (uid, p_enabled)
  on conflict (user_id) do update set platform_alerts = excluded.platform_alerts;
end $$;

-- Recibe quien tiene la plataforma (vinculada o publicada). Topes: 1 por autor y 10 en total cada 24 h
create function private.on_platform_post() returns trigger language plpgsql security definer set search_path = '' as
$$ declare open_community boolean;
begin
  if new.platform is null or new.kind = 'discussion' then return null; end if;
  select visibility = 'public' into open_community from public.communities where id = new.community_id;
  insert into public.notifications (user_id, actor_id, kind, post_id)
  select u.user_id, new.author_id, 'platform_post', new.id
  from (select user_id from public.linked_accounts where platform = new.platform
        union select author_id from public.posts where platform = new.platform and removed_at is null) u
  where u.user_id <> new.author_id
    and (open_community or exists (select 1 from public.memberships m where m.community_id = new.community_id and m.user_id = u.user_id))
    and not exists (select 1 from public.community_bans b where b.community_id = new.community_id and b.user_id = u.user_id)
    and not exists (select 1 from private.suspensions s where s.user_id = u.user_id)
    and not exists (select 1 from public.alert_settings a where a.user_id = u.user_id and not a.platform_alerts)
    and not private.blocked_between(u.user_id, new.author_id)
    and not exists (select 1 from public.notifications n where n.user_id = u.user_id and n.actor_id = new.author_id
          and n.kind = 'platform_post' and n.created_at > now() - interval '24 hours')
    and (select count(*) from public.notifications n where n.user_id = u.user_id
          and n.kind = 'platform_post' and n.created_at > now() - interval '24 hours') < 10
  limit 500;
  return null;
end $$;
create trigger alert_platform after insert on public.posts for each row execute function private.on_platform_post();

-- Puntos: amount en milésimas (1 = 0,001 punto)
create table public.point_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount integer not null check (amount <> 0),
  reason text not null check (reason in ('support','round','boost')),
  post_id uuid references public.posts(id) on delete set null,
  entry_id uuid references public.round_entries(id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index on public.point_ledger (user_id, post_id) where reason = 'support';
create unique index on public.point_ledger (user_id, entry_id) where reason = 'round';
create index on public.point_ledger (user_id);
create index on public.point_ledger (post_id);
create index on public.point_ledger (entry_id);

create function private.on_support_points() returns trigger language plpgsql security definer set search_path = '' as
$$ begin
  if tg_op = 'INSERT' then
    insert into public.point_ledger (user_id, amount, reason, post_id) values (new.user_id, 1, 'support', new.post_id)
    on conflict do nothing;
  -- quitar el apoyo devuelve el punto; si el autor borra la publicación, se conserva
  elsif exists (select 1 from public.posts where id = old.post_id) then
    delete from public.point_ledger where user_id = old.user_id and post_id = old.post_id and reason = 'support';
  end if;
  return null;
end $$;
create trigger award_points after insert or delete on public.post_supports for each row execute function private.on_support_points();

create function private.on_mark_points() returns trigger language plpgsql security definer set search_path = '' as
$$ begin
  if tg_op = 'INSERT' then
    insert into public.point_ledger (user_id, amount, reason, entry_id) values (new.user_id, 1, 'round', new.entry_id)
    on conflict do nothing;
  elsif exists (select 1 from public.round_entries where id = old.entry_id) then
    delete from public.point_ledger where user_id = old.user_id and entry_id = old.entry_id and reason = 'round';
  end if;
  return null;
end $$;
create trigger award_points after insert or delete on public.support_marks for each row execute function private.on_mark_points();

insert into public.point_ledger (user_id, amount, reason, post_id, created_at)
  select user_id, 1, 'support', post_id, created_at from public.post_supports;
insert into public.point_ledger (user_id, amount, reason, entry_id, created_at)
  select user_id, 1, 'round', entry_id, created_at from public.support_marks;

create table public.boosts (
  id bigint generated always as identity primary key,
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  ends_at timestamptz not null
);
create index on public.boosts (ends_at);
create index on public.boosts (post_id);
create index on public.boosts (user_id);

create function public.my_points() returns integer language sql stable set search_path = '' as
$$ select coalesce(sum(amount), 0)::integer from public.point_ledger where user_id = (select auth.uid()) $$;

-- Coste: 50 milésimas (0,050 puntos) por 24 h; un impulso activo por persona
create function public.boost_post(p_post uuid) returns timestamptz language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user(); p public.posts; until timestamptz := now() + interval '24 hours';
begin
  select * into p from public.posts where id = p_post and removed_at is null and kind <> 'discussion';
  if p.id is null or not exists (select 1 from public.communities where id = p.community_id and visibility = 'public') then
    raise exception 'not_found';
  end if;
  if p.author_id <> uid then raise exception 'forbidden'; end if;
  if exists (select 1 from public.boosts where user_id = uid and ends_at > now()) then raise exception 'boost_active'; end if;
  if (select coalesce(sum(amount), 0) from public.point_ledger where user_id = uid) < 50 then
    raise exception 'not_enough_points';
  end if;
  insert into public.point_ledger (user_id, amount, reason, post_id) values (uid, -50, 'boost', p_post);
  insert into public.boosts (post_id, user_id, ends_at) values (p_post, uid, until);
  return until;
end $$;

create function public.get_boosted(p_limit int default 5) returns setof public.posts language sql stable set search_path = '' as
$$ select p.* from public.boosts b join public.posts p on p.id = b.post_id
   where b.ends_at > now() and p.removed_at is null
   order by b.created_at desc limit least(greatest(p_limit, 1), 20) $$;

alter table public.alert_settings enable row level security;
alter table public.point_ledger enable row level security;
alter table public.boosts enable row level security;
create policy read_own on public.alert_settings for select to authenticated using (user_id = (select auth.uid()));
create policy read_own on public.point_ledger for select to authenticated using (user_id = (select auth.uid()));
create policy read_all on public.boosts for select using (true);
revoke all on public.alert_settings, public.point_ledger, public.boosts from anon, authenticated;
grant select on public.alert_settings, public.point_ledger to authenticated;
grant select on public.boosts to anon, authenticated;
revoke execute on function public.set_platform_alerts(boolean), public.boost_post(uuid), public.my_points() from public, anon;
grant execute on function public.set_platform_alerts(boolean), public.boost_post(uuid), public.my_points() to authenticated;
revoke execute on function public.get_boosted(int) from public;
grant execute on function public.get_boosted(int) to anon, authenticated;