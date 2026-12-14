-- Administración de la plataforma. Los administradores solo se asignan por SQL:
--   insert into private.admins (user_id) select id from auth.users where email = '<correo>';

create table private.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table private.suspensions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  reason text not null default '' check (char_length(reason) <= 500),
  created_at timestamptz not null default now()
);
create table private.admin_actions (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_id uuid not null,
  reason text not null default '',
  created_at timestamptz not null default now()
);

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from private.admins where user_id = (select auth.uid())) $$;

create function private.require_admin() returns uuid
language plpgsql stable security definer set search_path = '' as
$$ begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return auth.uid();
end $$;

create function private.is_suspended() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from private.suspensions where user_id = (select auth.uid())) $$;

-- Toda escritura por RPC pasa por aquí: una cuenta suspendida no puede escribir
create or replace function private.require_user() returns uuid
language plpgsql stable security definer set search_path = '' as
$$ begin
  if auth.uid() is null then raise exception 'auth_required'; end if;
  if private.is_suspended() then raise exception 'suspended'; end if;
  return auth.uid();
end $$;

-- El administrador puede moderar en cualquier comunidad
create or replace function private.is_mod(c uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select coalesce(private.role_in(c) in ('owner','mod'), false) or public.is_admin() $$;

alter policy update_own on public.profiles
  using (id = (select auth.uid()) and not private.is_suspended());
alter policy insert_own on public.linked_accounts
  with check (user_id = (select auth.uid()) and not private.is_suspended());

create function public.admin_overview() returns json
language plpgsql stable security definer set search_path = '' as
$$ declare since timestamptz := now() - interval '7 days';
begin
  perform private.require_admin();
  return json_build_object(
    'users', (select json_build_object('total', count(*), 'new_7d', count(*) filter (where created_at > since),
        'suspended', (select count(*) from private.suspensions)) from public.profiles),
    'communities', (select json_build_object('total', count(*), 'new_7d', count(*) filter (where created_at > since))
        from public.communities),
    'posts', (select json_build_object('total', count(*), 'new_7d', count(*) filter (where created_at > since))
        from public.posts where removed_at is null),
    'comments', (select json_build_object('total', count(*), 'new_7d', count(*) filter (where created_at > since))
        from public.comments where removed_at is null),
    'supports', (select json_build_object('total', count(*), 'new_7d', count(*) filter (where created_at > since))
        from public.post_supports),
    'reports_open', (select count(*) from public.reports where resolved_at is null),
    'daily', (select json_agg(json_build_object(
          'day', d::date,
          'users', (select count(*) from public.profiles where created_at >= d and created_at < d + interval '1 day'),
          'posts', (select count(*) from public.posts where created_at >= d and created_at < d + interval '1 day'),
          'comments', (select count(*) from public.comments where created_at >= d and created_at < d + interval '1 day'),
          'supports', (select count(*) from public.post_supports where created_at >= d and created_at < d + interval '1 day')
        ) order by d)
        from generate_series(date_trunc('day', now()) - interval '13 days', date_trunc('day', now()), interval '1 day') d),
    'platforms', (select coalesce(json_agg(json_build_object('platform', platform, 'posts', n) order by n desc), '[]'::json)
        from (select platform, count(*) n from public.posts
              where platform is not null and removed_at is null group by platform) s)
  );
end $$;

create function public.admin_users(p_search text default '', p_limit int default 20, p_offset int default 0)
returns table (id uuid, username text, display_name text, email text, created_at timestamptz,
  last_sign_in_at timestamptz, suspended boolean, posts_count bigint, communities_count bigint, total_count bigint)
language plpgsql stable security definer set search_path = '' as
$$ #variable_conflict use_column
begin
  perform private.require_admin();
  return query
  select p.id, p.username::text, p.display_name, u.email::text, p.created_at, u.last_sign_in_at,
    exists (select 1 from private.suspensions s where s.user_id = p.id),
    (select count(*) from public.posts po where po.author_id = p.id and po.removed_at is null),
    (select count(*) from public.memberships m where m.user_id = p.id),
    count(*) over ()
  from public.profiles p join auth.users u on u.id = p.id
  where coalesce(p_search, '') = ''
     or strpos(lower(p.username::text || ' ' || p.display_name || ' ' || coalesce(u.email, '')), lower(p_search)) > 0
  order by p.created_at desc
  limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0);
end $$;

create function public.admin_communities(p_search text default '', p_limit int default 20, p_offset int default 0)
returns table (id uuid, slug text, name text, visibility public.visibility, member_count int,
  posts_count bigint, open_reports bigint, created_at timestamptz, total_count bigint)
language plpgsql stable security definer set search_path = '' as
$$ #variable_conflict use_column
begin
  perform private.require_admin();
  return query
  select c.id, c.slug, c.name, c.visibility, c.member_count,
    (select count(*) from public.posts p where p.community_id = c.id and p.removed_at is null),
    (select count(*) from public.reports r where r.community_id = c.id and r.resolved_at is null),
    c.created_at, count(*) over ()
  from public.communities c
  where coalesce(p_search, '') = '' or strpos(lower(c.name || ' ' || c.slug), lower(p_search)) > 0
  order by c.member_count desc, c.created_at desc
  limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0);
end $$;

create function public.admin_reports(p_open_only boolean default true, p_limit int default 20, p_offset int default 0)
returns table (id uuid, reason text, created_at timestamptz, resolved_at timestamptz, community_slug text,
  community_name text, reporter_username text, post_id uuid, comment_id uuid, content text, author_id uuid,
  author_username text, content_removed boolean, total_count bigint)
language plpgsql stable security definer set search_path = '' as
$$ #variable_conflict use_column
begin
  perform private.require_admin();
  return query
  select r.id, r.reason, r.created_at, r.resolved_at, c.slug, c.name, rp.username::text,
    r.post_id, r.comment_id, left(coalesce(cm.body, p.title), 300), a.id, a.username::text,
    coalesce(cm.removed_at, p.removed_at) is not null, count(*) over ()
  from public.reports r
  join public.communities c on c.id = r.community_id
  join public.profiles rp on rp.id = r.reporter_id
  left join public.posts p on p.id = r.post_id
  left join public.comments cm on cm.id = r.comment_id
  left join public.profiles a on a.id = coalesce(cm.author_id, p.author_id)
  where not p_open_only or r.resolved_at is null
  order by r.created_at desc
  limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0);
end $$;

-- Une las acciones de administración y las de moderación
create function public.admin_activity(p_limit int default 50)
returns table (id text, created_at timestamptz, actor_username text, action text, target_id uuid, reason text)
language plpgsql stable security definer set search_path = '' as
$$ #variable_conflict use_column
begin
  perform private.require_admin();
  return query
  select x.id, x.created_at, p.username::text, x.action, x.target_id, x.reason
  from (
    select 'a' || a.id as id, a.created_at, a.actor_id, a.action, a.target_id, a.reason from private.admin_actions a
    union all
    select 'm' || m.id, m.created_at, m.actor_id, m.action, m.target_id, m.reason from public.mod_actions m
  ) x
  left join public.profiles p on p.id = x.actor_id
  order by x.created_at desc
  limit least(greatest(p_limit, 1), 200);
end $$;

create function public.admin_suspend_user(p_user uuid, p_suspended boolean, p_reason text default '') returns void
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_admin();
begin
  if p_user = uid or exists (select 1 from private.admins where user_id = p_user) then
    raise exception 'forbidden';
  end if;
  if not exists (select 1 from public.profiles where id = p_user) then raise exception 'not_found'; end if;
  if p_suspended then
    insert into private.suspensions (user_id, reason) values (p_user, coalesce(p_reason, ''))
    on conflict (user_id) do update set reason = excluded.reason;
  else
    delete from private.suspensions where user_id = p_user;
  end if;
  insert into private.admin_actions (actor_id, action, target_id, reason)
  values (uid, case when p_suspended then 'suspend_user' else 'unsuspend_user' end, p_user, coalesce(p_reason, ''));
end $$;

revoke execute on function public.is_admin(), public.admin_overview(), public.admin_users(text, int, int),
  public.admin_communities(text, int, int), public.admin_reports(boolean, int, int), public.admin_activity(int),
  public.admin_suspend_user(uuid, boolean, text) from public, anon;
grant execute on function public.is_admin(), public.admin_overview(), public.admin_users(text, int, int),
  public.admin_communities(text, int, int), public.admin_reports(boolean, int, int), public.admin_activity(int),
  public.admin_suspend_user(uuid, boolean, text) to authenticated;
revoke execute on function private.require_admin(), private.is_suspended() from public;
grant execute on function private.is_suspended() to authenticated;
-- is_mod se evalúa en políticas de lectura, también sin sesión
grant execute on function public.is_admin() to anon;
