-- Esquema inicial de Stream Follows
-- Lectura: RLS. Escritura con reglas: funciones RPC (security definer).

create extension if not exists citext with schema extensions;
create schema if not exists private;

-- ───────── Tipos ─────────
create type public.platform as enum ('facebook','instagram','tiktok','youtube','spotify','kick','twitch');
create type public.member_role as enum ('owner','mod','member');
create type public.visibility as enum ('public','private');
create type public.post_kind as enum ('discussion','showcase','live');

-- ───────── Tablas ─────────
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username extensions.citext not null unique check (username::text ~ '^[A-Za-z0-9_]{3,24}$'),
  display_name text not null default '' check (char_length(display_name) <= 60),
  bio text not null default '' check (char_length(bio) <= 300),
  avatar_url text check (avatar_url is null or (avatar_url ~ '^https://' and char_length(avatar_url) <= 500)),
  created_at timestamptz not null default now()
);

create table public.linked_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  platform public.platform not null,
  handle text not null check (char_length(handle) between 1 and 80),
  url text not null check (char_length(url) <= 500),
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, platform)
);

create table public.communities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 40),
  name text not null check (char_length(name) between 3 and 60),
  description text not null default '' check (char_length(description) <= 500),
  rules text not null default '' check (char_length(rules) <= 4000),
  visibility public.visibility not null default 'public',
  created_by uuid references public.profiles(id) on delete set null,
  member_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table public.memberships (
  community_id uuid not null references public.communities(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.member_role not null default 'member',
  joined_at timestamptz not null default now(),
  primary key (community_id, user_id)
);

create table public.community_invites (
  code text primary key default replace(gen_random_uuid()::text, '-', ''),
  community_id uuid not null references public.communities(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  expires_at timestamptz not null default now() + interval '7 days',
  max_uses integer not null default 50 check (max_uses between 1 and 1000),
  uses integer not null default 0
);

create table public.community_bans (
  community_id uuid not null references public.communities(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  reason text not null default '' check (char_length(reason) <= 500),
  created_at timestamptz not null default now(),
  primary key (community_id, user_id)
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  kind public.post_kind not null default 'discussion',
  title text not null check (char_length(title) between 3 and 140),
  body text not null default '' check (char_length(body) <= 10000),
  url text check (url is null or char_length(url) <= 500),
  platform public.platform,
  comment_count integer not null default 0,
  removed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  removed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.support_rounds (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities(id) on delete cascade,
  created_by uuid references public.profiles(id) on delete set null,
  title text not null check (char_length(title) between 3 and 100),
  ends_at timestamptz not null,
  closed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.round_entries (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.support_rounds(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  url text not null check (char_length(url) <= 500),
  platform public.platform not null,
  note text not null default '' check (char_length(note) <= 280),
  support_count integer not null default 0,
  created_at timestamptz not null default now(),
  unique (round_id, user_id)
);

create table public.support_marks (
  entry_id uuid not null references public.round_entries(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (entry_id, user_id)
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities(id) on delete cascade,
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid references public.posts(id) on delete cascade,
  comment_id uuid references public.comments(id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 500),
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  check (num_nonnulls(post_id, comment_id) = 1)
);

create table public.mod_actions (
  id bigint generated always as identity primary key,
  community_id uuid not null references public.communities(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_id uuid not null,
  reason text not null default '',
  created_at timestamptz not null default now()
);

-- ───────── Índices ─────────
create index on public.communities (created_by);
create index on public.memberships (user_id);
create index on public.community_invites (community_id);
create index on public.community_invites (created_by);
create index on public.community_bans (user_id);
create index on public.posts (community_id, kind, created_at desc);
create index on public.posts (author_id, created_at desc);
create index on public.comments (post_id, created_at);
create index on public.comments (author_id, created_at desc);
create index on public.support_rounds (community_id, created_at desc);
create index on public.support_rounds (created_by);
create index on public.round_entries (user_id);
create index on public.support_marks (user_id);
create index on public.reports (community_id, created_at desc);
create index on public.reports (reporter_id);
create index on public.reports (post_id);
create index on public.reports (comment_id);
create index on public.mod_actions (community_id, created_at desc);
create index on public.mod_actions (actor_id);

-- ───────── Funciones internas ─────────
create function private.role_in(c uuid) returns public.member_role
language sql stable security definer set search_path = '' as
$$ select role from public.memberships where community_id = c and user_id = (select auth.uid()) $$;

create function private.can_read(c uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.communities where id = c and visibility = 'public')
       or private.role_in(c) is not null $$;

create function private.is_mod(c uuid) returns boolean
language sql stable security definer set search_path = '' as
$$ select coalesce(private.role_in(c) in ('owner','mod'), false) $$;

create function private.require_user() returns uuid
language plpgsql stable set search_path = '' as
$$ begin
  if auth.uid() is null then raise exception 'auth_required'; end if;
  return auth.uid();
end $$;

create function private.require_member(c uuid) returns uuid
language plpgsql stable set search_path = '' as
$$ declare uid uuid := private.require_user();
begin
  if private.role_in(c) is null then raise exception 'not_member'; end if;
  return uid;
end $$;

-- Solo se aceptan enlaces https de las plataformas soportadas
create function private.platform_of(u text) returns public.platform
language sql immutable set search_path = '' as
$$ select case
  when u ~* '^https://([a-z0-9-]+\.)*(facebook\.com|fb\.watch)([/?#]|$)' then 'facebook'
  when u ~* '^https://([a-z0-9-]+\.)*instagram\.com([/?#]|$)' then 'instagram'
  when u ~* '^https://([a-z0-9-]+\.)*tiktok\.com([/?#]|$)' then 'tiktok'
  when u ~* '^https://([a-z0-9-]+\.)*(youtube\.com|youtu\.be)([/?#]|$)' then 'youtube'
  when u ~* '^https://open\.spotify\.com([/?#]|$)' then 'spotify'
  when u ~* '^https://([a-z0-9-]+\.)*kick\.com([/?#]|$)' then 'kick'
  when u ~* '^https://([a-z0-9-]+\.)*twitch\.tv([/?#]|$)' then 'twitch'
end::public.platform $$;

-- ───────── Disparadores ─────────
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as
$$ declare wanted text := new.raw_user_meta_data->>'username';
begin
  if wanted is null or wanted !~ '^[A-Za-z0-9_]{3,24}$'
     or exists (select 1 from public.profiles where username operator(extensions.=) wanted::extensions.citext) then
    wanted := 'user_' || substr(replace(new.id::text, '-', ''), 1, 16);
  end if;
  insert into public.profiles (id, username, display_name)
  values (new.id, wanted, left(coalesce(new.raw_user_meta_data->>'display_name', ''), 60));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

create function private.check_linked_account() returns trigger
language plpgsql security definer set search_path = '' as
$$ begin
  if private.platform_of(new.url) is distinct from new.platform then raise exception 'invalid_url'; end if;
  return new;
end $$;
create trigger linked_account_url before insert or update on public.linked_accounts
  for each row execute function private.check_linked_account();

create function private.count_members() returns trigger
language plpgsql security definer set search_path = '' as
$$ begin
  if tg_op = 'INSERT' then
    update public.communities set member_count = member_count + 1 where id = new.community_id;
  else
    update public.communities set member_count = member_count - 1 where id = old.community_id;
  end if;
  return null;
end $$;
create trigger memberships_count after insert or delete on public.memberships
  for each row execute function private.count_members();

create function private.count_comments() returns trigger
language plpgsql security definer set search_path = '' as
$$ begin
  if tg_op = 'INSERT' then
    update public.posts set comment_count = comment_count + 1 where id = new.post_id;
  elsif tg_op = 'DELETE' then
    if old.removed_at is null then
      update public.posts set comment_count = comment_count - 1 where id = old.post_id;
    end if;
  elsif old.removed_at is null and new.removed_at is not null then
    update public.posts set comment_count = comment_count - 1 where id = new.post_id;
  end if;
  return null;
end $$;
create trigger comments_count after insert or update or delete on public.comments
  for each row execute function private.count_comments();

create function private.count_supports() returns trigger
language plpgsql security definer set search_path = '' as
$$ begin
  if tg_op = 'INSERT' then
    update public.round_entries set support_count = support_count + 1 where id = new.entry_id;
  else
    update public.round_entries set support_count = support_count - 1 where id = old.entry_id;
  end if;
  return null;
end $$;
create trigger marks_count after insert or delete on public.support_marks
  for each row execute function private.count_supports();

-- ───────── RLS ─────────
alter table public.profiles          enable row level security;
alter table public.linked_accounts   enable row level security;
alter table public.communities       enable row level security;
alter table public.memberships       enable row level security;
alter table public.community_invites enable row level security;
alter table public.community_bans    enable row level security;
alter table public.posts             enable row level security;
alter table public.comments          enable row level security;
alter table public.support_rounds    enable row level security;
alter table public.round_entries     enable row level security;
alter table public.support_marks     enable row level security;
alter table public.reports           enable row level security;
alter table public.mod_actions       enable row level security;

create policy read_all on public.profiles for select using (true);
create policy update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy read_all on public.linked_accounts for select using (true);
create policy insert_own on public.linked_accounts for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy delete_own on public.linked_accounts for delete to authenticated
  using (user_id = (select auth.uid()));

create policy read_visible on public.communities for select
  using (visibility = 'public' or private.role_in(id) is not null);
create policy read_visible on public.memberships for select using (private.can_read(community_id));
create policy read_mods on public.community_invites for select to authenticated using (private.is_mod(community_id));
create policy read_mods on public.community_bans for select to authenticated using (private.is_mod(community_id));
create policy read_visible on public.posts for select
  using (removed_at is null and private.can_read(community_id));
create policy read_visible on public.comments for select
  using (removed_at is null and exists (select 1 from public.posts p where p.id = post_id));
create policy read_visible on public.support_rounds for select using (private.can_read(community_id));
create policy read_visible on public.round_entries for select
  using (exists (select 1 from public.support_rounds r where r.id = round_id));
create policy read_visible on public.support_marks for select
  using (exists (select 1 from public.round_entries e where e.id = entry_id));
create policy read_mods on public.reports for select to authenticated using (private.is_mod(community_id));
create policy read_mods on public.mod_actions for select to authenticated using (private.is_mod(community_id));

-- ───────── RPC ─────────
create function public.create_community(p_slug text, p_name text, p_description text default '',
  p_visibility public.visibility default 'public') returns public.communities
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user(); c public.communities;
begin
  if (select count(*) from public.communities where created_by = uid and created_at > now() - interval '24 hours') >= 3 then
    raise exception 'rate_limited';
  end if;
  insert into public.communities (slug, name, description, visibility, created_by)
  values (p_slug, p_name, coalesce(p_description, ''), p_visibility, uid) returning * into c;
  insert into public.memberships (community_id, user_id, role) values (c.id, uid, 'owner');
  select * into c from public.communities where id = c.id;
  return c;
end $$;

create function public.join_community(p_community uuid) returns void
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user();
begin
  if not exists (select 1 from public.communities where id = p_community and visibility = 'public') then
    raise exception 'not_found';
  end if;
  if exists (select 1 from public.community_bans where community_id = p_community and user_id = uid) then
    raise exception 'banned';
  end if;
  insert into public.memberships (community_id, user_id) values (p_community, uid) on conflict do nothing;
end $$;

create function public.create_invite(p_community uuid) returns text
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_member(p_community); v_code text;
begin
  if not private.is_mod(p_community) then raise exception 'forbidden'; end if;
  insert into public.community_invites (community_id, created_by) values (p_community, uid) returning code into v_code;
  return v_code;
end $$;

create function public.join_with_invite(p_code text) returns uuid
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user(); inv public.community_invites; added integer;
begin
  select * into inv from public.community_invites where code = p_code for update;
  if inv.code is null or inv.expires_at < now() or inv.uses >= inv.max_uses then
    raise exception 'invalid_invite';
  end if;
  if exists (select 1 from public.community_bans where community_id = inv.community_id and user_id = uid) then
    raise exception 'banned';
  end if;
  insert into public.memberships (community_id, user_id) values (inv.community_id, uid) on conflict do nothing;
  get diagnostics added = row_count;
  if added > 0 then update public.community_invites set uses = uses + 1 where code = p_code; end if;
  return inv.community_id;
end $$;

create function public.leave_community(p_community uuid) returns void
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_member(p_community);
begin
  if private.role_in(p_community) = 'owner' then raise exception 'owner_cannot_leave'; end if;
  delete from public.memberships where community_id = p_community and user_id = uid;
end $$;

create function public.create_post(p_community uuid, p_kind public.post_kind, p_title text,
  p_body text default '', p_url text default null) returns public.posts
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_member(p_community); p public.posts; v_platform public.platform;
begin
  if p_url is not null then
    v_platform := private.platform_of(p_url);
    if v_platform is null then raise exception 'invalid_url'; end if;
  end if;
  if p_kind <> 'discussion' then
    if p_url is null then raise exception 'url_required'; end if;
    if (select count(*) from public.posts where author_id = uid and community_id = p_community
        and kind <> 'discussion' and created_at > now() - interval '24 hours') >= 2 then
      raise exception 'daily_limit';
    end if;
    -- Antes de promocionarse hay que comentar a otros (si ya hay algo que comentar)
    if not private.is_mod(p_community)
       and exists (select 1 from public.posts where community_id = p_community and author_id <> uid and removed_at is null)
       and not exists (select 1 from public.comments cm join public.posts po on po.id = cm.post_id
                       where po.community_id = p_community and po.author_id <> uid
                         and cm.author_id = uid and cm.removed_at is null) then
      raise exception 'comment_first';
    end if;
  elsif (select count(*) from public.posts where author_id = uid and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'rate_limited';
  end if;
  insert into public.posts (community_id, author_id, kind, title, body, url, platform)
  values (p_community, uid, p_kind, p_title, coalesce(p_body, ''), p_url, v_platform) returning * into p;
  return p;
end $$;

create function public.add_comment(p_post uuid, p_body text) returns public.comments
language plpgsql security definer set search_path = '' as
$$ declare uid uuid; c uuid; r public.comments;
begin
  select community_id into c from public.posts where id = p_post and removed_at is null;
  if c is null then raise exception 'not_found'; end if;
  uid := private.require_member(c);
  if (select count(*) from public.comments where author_id = uid and created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'rate_limited';
  end if;
  insert into public.comments (post_id, author_id, body) values (p_post, uid, p_body) returning * into r;
  return r;
end $$;

create function public.create_round(p_community uuid, p_title text, p_hours integer default 24)
returns public.support_rounds
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_member(p_community); r public.support_rounds;
begin
  if not private.is_mod(p_community) then raise exception 'forbidden'; end if;
  if p_hours is null or p_hours not between 1 and 168 then raise exception 'invalid_duration'; end if;
  insert into public.support_rounds (community_id, created_by, title, ends_at)
  values (p_community, uid, p_title, now() + make_interval(hours => p_hours)) returning * into r;
  return r;
end $$;

create function public.submit_entry(p_round uuid, p_url text, p_note text default '')
returns public.round_entries
language plpgsql security definer set search_path = '' as
$$ declare uid uuid; r public.support_rounds; e public.round_entries; v_platform public.platform;
begin
  select * into r from public.support_rounds where id = p_round;
  if r.id is null then raise exception 'not_found'; end if;
  uid := private.require_member(r.community_id);
  if r.closed_at is not null or r.ends_at < now() then raise exception 'round_closed'; end if;
  v_platform := private.platform_of(p_url);
  if v_platform is null then raise exception 'invalid_url'; end if;
  insert into public.round_entries (round_id, user_id, url, platform, note)
  values (p_round, uid, p_url, v_platform, coalesce(p_note, '')) returning * into e;
  return e;
end $$;

-- Apoyo declarado por el usuario: no se verifica en la plataforma externa
create function public.set_support(p_entry uuid, p_supported boolean default true) returns void
language plpgsql security definer set search_path = '' as
$$ declare uid uuid; owner_id uuid; r public.support_rounds;
begin
  select e.user_id into owner_id from public.round_entries e where e.id = p_entry;
  select sr.* into r from public.support_rounds sr
    join public.round_entries e on e.round_id = sr.id where e.id = p_entry;
  if r.id is null then raise exception 'not_found'; end if;
  uid := private.require_member(r.community_id);
  if owner_id = uid then raise exception 'own_entry'; end if;
  if r.closed_at is not null or r.ends_at < now() then raise exception 'round_closed'; end if;
  if p_supported then
    insert into public.support_marks (entry_id, user_id) values (p_entry, uid) on conflict do nothing;
  else
    delete from public.support_marks where entry_id = p_entry and user_id = uid;
  end if;
end $$;

create function public.report_content(p_reason text, p_post uuid default null, p_comment uuid default null)
returns void
language plpgsql security definer set search_path = '' as
$$ declare uid uuid; c uuid;
begin
  if num_nonnulls(p_post, p_comment) <> 1 then raise exception 'invalid_target'; end if;
  if p_post is not null then
    select community_id into c from public.posts where id = p_post;
  else
    select po.community_id into c from public.comments cm
      join public.posts po on po.id = cm.post_id where cm.id = p_comment;
  end if;
  if c is null then raise exception 'not_found'; end if;
  uid := private.require_member(c);
  insert into public.reports (community_id, reporter_id, post_id, comment_id, reason)
  values (c, uid, p_post, p_comment, p_reason);
end $$;

create function public.remove_post(p_post uuid, p_reason text default '') returns void
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user(); p public.posts;
begin
  select * into p from public.posts where id = p_post and removed_at is null;
  if p.id is null then raise exception 'not_found'; end if;
  if p.author_id <> uid and not private.is_mod(p.community_id) then raise exception 'forbidden'; end if;
  update public.posts set removed_at = now() where id = p_post;
  if p.author_id <> uid then
    insert into public.mod_actions (community_id, actor_id, action, target_id, reason)
    values (p.community_id, uid, 'remove_post', p_post, coalesce(p_reason, ''));
  end if;
end $$;

create function public.remove_comment(p_comment uuid, p_reason text default '') returns void
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user(); v_author uuid; c uuid;
begin
  select cm.author_id, po.community_id into v_author, c
  from public.comments cm join public.posts po on po.id = cm.post_id
  where cm.id = p_comment and cm.removed_at is null;
  if c is null then raise exception 'not_found'; end if;
  if v_author <> uid and not private.is_mod(c) then raise exception 'forbidden'; end if;
  update public.comments set removed_at = now() where id = p_comment;
  if v_author <> uid then
    insert into public.mod_actions (community_id, actor_id, action, target_id, reason)
    values (c, uid, 'remove_comment', p_comment, coalesce(p_reason, ''));
  end if;
end $$;

create function public.set_member_role(p_community uuid, p_user uuid, p_role public.member_role) returns void
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_member(p_community);
begin
  if private.role_in(p_community) <> 'owner' or p_user = uid or p_role = 'owner' then
    raise exception 'forbidden';
  end if;
  update public.memberships set role = p_role where community_id = p_community and user_id = p_user;
  if not found then raise exception 'not_found'; end if;
  insert into public.mod_actions (community_id, actor_id, action, target_id, reason)
  values (p_community, uid, 'set_role', p_user, p_role::text);
end $$;

create function public.ban_member(p_community uuid, p_user uuid, p_reason text default '') returns void
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_member(p_community); target public.member_role;
begin
  if not private.is_mod(p_community) or p_user = uid then raise exception 'forbidden'; end if;
  select role into target from public.memberships where community_id = p_community and user_id = p_user;
  if target = 'owner' or (target = 'mod' and private.role_in(p_community) <> 'owner') then
    raise exception 'forbidden';
  end if;
  insert into public.community_bans (community_id, user_id, reason)
  values (p_community, p_user, coalesce(p_reason, '')) on conflict do nothing;
  delete from public.memberships where community_id = p_community and user_id = p_user;
  insert into public.mod_actions (community_id, actor_id, action, target_id, reason)
  values (p_community, uid, 'ban', p_user, coalesce(p_reason, ''));
end $$;

-- ───────── Permisos (mínimo privilegio) ─────────
revoke all on all tables in schema public from anon, authenticated;
grant select on public.profiles, public.linked_accounts, public.communities, public.memberships,
  public.posts, public.comments, public.support_rounds, public.round_entries, public.support_marks
  to anon, authenticated;
grant select on public.community_invites, public.community_bans, public.reports, public.mod_actions
  to authenticated;
grant update (username, display_name, bio, avatar_url) on public.profiles to authenticated;
grant insert (platform, handle, url), delete on public.linked_accounts to authenticated;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
grant usage on schema private to anon, authenticated;
revoke execute on all functions in schema private from public;
grant execute on function private.role_in(uuid), private.can_read(uuid), private.is_mod(uuid)
  to anon, authenticated;
