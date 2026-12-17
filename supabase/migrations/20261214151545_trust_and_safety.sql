-- Consentimiento
create table public.consents (
  user_id uuid not null references public.profiles(id) on delete cascade,
  version text not null check (char_length(version) between 1 and 20),
  accepted_at timestamptz not null default now(),
  primary key (user_id, version)
);
create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as
$$ declare wanted text := new.raw_user_meta_data->>'username'; v text := new.raw_user_meta_data->>'privacy_version';
begin
  if wanted is null or wanted !~ '^[A-Za-z0-9_]{3,24}$'
     or exists (select 1 from public.profiles where username operator(extensions.=) wanted::extensions.citext) then
    wanted := 'user_' || substr(replace(new.id::text, '-', ''), 1, 16);
  end if;
  insert into public.profiles (id, username, display_name)
  values (new.id, wanted, left(coalesce(new.raw_user_meta_data->>'display_name', ''), 60));
  if char_length(v) between 1 and 20 then
    insert into public.consents (user_id, version) values (new.id, v);
  end if;
  return new;
end $$;
create function public.accept_privacy(p_version text) returns void language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user();
begin
  insert into public.consents (user_id, version) values (uid, p_version) on conflict do nothing;
end $$;

-- Bloquear y ocultar
create table public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id), check (blocker_id <> blocked_id)
);
create index on public.blocks (blocked_id);
create table public.hidden_posts (
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  primary key (user_id, post_id)
);
create index on public.hidden_posts (post_id);

create function private.blocked_between(a uuid, b uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.blocks where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)) $$;
create function private.is_blocked(other uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select private.blocked_between((select auth.uid()), other) $$;

create policy hide_blocked on public.posts as restrictive for select to authenticated
  using (not private.is_blocked(author_id)
    and not exists (select 1 from public.hidden_posts h where h.post_id = id and h.user_id = (select auth.uid())));
create policy hide_blocked on public.comments as restrictive for select to authenticated using (not private.is_blocked(author_id));
create policy hide_blocked on public.messages as restrictive for select to authenticated using (not private.is_blocked(author_id));
create policy hide_blocked on public.gamer_profiles as restrictive for select to authenticated using (not private.is_blocked(user_id));
create policy hide_blocked on public.lfg_posts as restrictive for select to authenticated using (not private.is_blocked(author_id));
create policy hide_blocked on public.round_entries as restrictive for select to authenticated using (not private.is_blocked(user_id));

-- Sin interacción entre cuentas bloqueadas
create function private.guard_block() returns trigger language plpgsql security definer set search_path = '' as
$$ declare actor uuid; target uuid;
begin
  if tg_table_name = 'follows' then actor := new.follower_id; target := new.followed_id;
  elsif tg_table_name = 'comments' then actor := new.author_id; select author_id into target from public.posts where id = new.post_id;
  elsif tg_table_name = 'post_supports' then actor := new.user_id; select author_id into target from public.posts where id = new.post_id;
  elsif tg_table_name = 'lfg_requests' then actor := new.user_id; select author_id into target from public.lfg_posts where id = new.lfg_id;
  else actor := new.user_id; select user_id into target from public.round_entries where id = new.entry_id;
  end if;
  if private.blocked_between(actor, target) then raise exception 'blocked'; end if;
  return new;
end $$;
create trigger guard_block before insert on public.follows for each row execute function private.guard_block();
create trigger guard_block before insert on public.comments for each row execute function private.guard_block();
create trigger guard_block before insert on public.post_supports for each row execute function private.guard_block();
create trigger guard_block before insert on public.lfg_requests for each row execute function private.guard_block();
create trigger guard_block before insert on public.support_marks for each row execute function private.guard_block();

create function public.toggle_block(p_user uuid) returns boolean language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user();
begin
  if p_user = uid then raise exception 'own_entry'; end if;
  delete from public.blocks where blocker_id = uid and blocked_id = p_user;
  if found then return false; end if;
  if not exists (select 1 from public.profiles where id = p_user) then raise exception 'not_found'; end if;
  insert into public.blocks (blocker_id, blocked_id) values (uid, p_user);
  delete from public.follows where (follower_id = uid and followed_id = p_user) or (follower_id = p_user and followed_id = uid);
  return true;
end $$;
create function public.toggle_hide(p_post uuid) returns boolean language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user();
begin
  delete from public.hidden_posts where user_id = uid and post_id = p_post;
  if found then return false; end if;
  if not exists (select 1 from public.posts where id = p_post) then raise exception 'not_found'; end if;
  insert into public.hidden_posts (user_id, post_id) values (uid, p_post);
  return true;
end $$;

-- Apoyo: registro de apertura y límites de frecuencia
create table public.link_opens (
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  opened_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
create index on public.link_opens (post_id);
create index on public.post_supports (user_id, created_at desc);
create function public.open_post(p_post uuid) returns void language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user(); c uuid;
begin
  select community_id into c from public.posts where id = p_post and removed_at is null;
  if c is null or not private.can_read(c) then raise exception 'not_found'; end if;
  insert into public.link_opens (user_id, post_id) values (uid, p_post) on conflict do nothing;
end $$;
create function private.guard_support_rate() returns trigger language plpgsql security definer set search_path = '' as
$$ begin
  if (select count(*) from public.post_supports where user_id = new.user_id and created_at > now() - interval '1 minute') >= 10
     or (select count(*) from public.post_supports where user_id = new.user_id and created_at > now() - interval '24 hours') >= 60 then
    raise exception 'rate_limited';
  end if;
  return new;
end $$;
create trigger guard_rate before insert on public.post_supports for each row execute function private.guard_support_rate();

-- Reportes de publicaciones, comentarios, mensajes y personas
alter table public.reports
  alter column community_id drop not null,
  add column category text not null default 'other'
    check (category in ('spam','harassment','sexual','violence','malicious_link','bots','other')),
  add column message_id uuid references public.messages(id) on delete cascade,
  add column user_id uuid references public.profiles(id) on delete cascade,
  drop constraint reports_check,
  add constraint reports_one_target check (num_nonnulls(post_id, comment_id, message_id, user_id) = 1);
create index on public.reports (message_id);
create index on public.reports (user_id);

create function public.report_target(p_category text, p_reason text default '', p_post uuid default null,
  p_comment uuid default null, p_message uuid default null, p_user uuid default null) returns void
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user(); c uuid;
begin
  if num_nonnulls(p_post, p_comment, p_message, p_user) <> 1 then raise exception 'invalid_target'; end if;
  if p_post is not null then
    select community_id into c from public.posts where id = p_post;
  elsif p_comment is not null then
    select po.community_id into c from public.comments cm join public.posts po on po.id = cm.post_id where cm.id = p_comment;
  elsif p_message is not null then
    select community_id into c from public.messages where id = p_message;
  elsif p_user = uid then raise exception 'own_entry';
  elsif not exists (select 1 from public.profiles where id = p_user) then raise exception 'not_found';
  end if;
  if p_user is null then
    if c is null then raise exception 'not_found'; end if;
    if private.role_in(c) is null then raise exception 'not_member'; end if;
  end if;
  if exists (select 1 from public.reports where reporter_id = uid and resolved_at is null
      and (post_id = p_post or comment_id = p_comment or message_id = p_message or user_id = p_user)) then
    raise exception 'already_reported';
  end if;
  if (select count(*) from public.reports where reporter_id = uid and created_at > now() - interval '24 hours') >= 20 then
    raise exception 'rate_limited';
  end if;
  insert into public.reports (community_id, reporter_id, post_id, comment_id, message_id, user_id, category, reason)
  values (c, uid, p_post, p_comment, p_message, p_user, p_category,
    case when char_length(trim(coalesce(p_reason, ''))) >= 3 then trim(p_reason) else p_category end);
end $$;

drop function public.admin_reports(boolean, int, int);
create function public.admin_reports(p_open_only boolean default true, p_limit int default 20, p_offset int default 0)
returns table (id uuid, reason text, created_at timestamptz, resolved_at timestamptz, community_slug text,
  community_name text, reporter_username text, post_id uuid, comment_id uuid, content text, author_id uuid,
  author_username text, content_removed boolean, total_count bigint, category text, message_id uuid, user_id uuid)
language plpgsql stable security definer set search_path = '' as
$$ #variable_conflict use_column
begin
  perform private.require_admin();
  return query
  select r.id, r.reason, r.created_at, r.resolved_at, c.slug, c.name, rp.username::text,
    r.post_id, r.comment_id, left(coalesce(cm.body, p.title, m.body, a.bio), 300), a.id, a.username::text,
    coalesce(cm.removed_at, p.removed_at) is not null, count(*) over (), r.category, r.message_id, r.user_id
  from public.reports r
  left join public.communities c on c.id = r.community_id
  join public.profiles rp on rp.id = r.reporter_id
  left join public.posts p on p.id = r.post_id
  left join public.comments cm on cm.id = r.comment_id
  left join public.messages m on m.id = r.message_id
  left join public.profiles a on a.id = coalesce(cm.author_id, p.author_id, m.author_id, r.user_id)
  where not p_open_only or r.resolved_at is null
  order by r.created_at desc
  limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0);
end $$;

-- Pares con apoyo recíproco repetido (indicador, no sanción)
create function public.admin_reciprocity(p_days int default 7)
returns table (user_a text, user_b text, a_to_b bigint, b_to_a bigint)
language plpgsql stable security definer set search_path = '' as
$$ begin
  perform private.require_admin();
  return query
  with s as (
    select ps.user_id as giver, po.author_id as receiver, count(*) as n
    from public.post_supports ps join public.posts po on po.id = ps.post_id
    where ps.created_at > now() - make_interval(days => least(greatest(p_days, 1), 90))
    group by 1, 2)
  select ua.username::text, ub.username::text, x.n, y.n
  from s x join s y on y.giver = x.receiver and y.receiver = x.giver and x.giver < x.receiver
  join public.profiles ua on ua.id = x.giver join public.profiles ub on ub.id = x.receiver
  where least(x.n, y.n) >= 2
  order by least(x.n, y.n) desc limit 50;
end $$;

alter table public.consents enable row level security;
alter table public.blocks enable row level security;
alter table public.hidden_posts enable row level security;
alter table public.link_opens enable row level security;
create policy read_own on public.consents for select to authenticated using (user_id = (select auth.uid()));
create policy read_own on public.blocks for select to authenticated using (blocker_id = (select auth.uid()));
create policy read_own on public.hidden_posts for select to authenticated using (user_id = (select auth.uid()));
create policy read_own on public.link_opens for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.consents, public.blocks, public.hidden_posts, public.link_opens from anon, authenticated;
grant select on public.consents, public.blocks, public.hidden_posts, public.link_opens to authenticated;
revoke execute on function public.accept_privacy(text), public.toggle_block(uuid), public.toggle_hide(uuid),
  public.open_post(uuid), public.report_target(text, text, uuid, uuid, uuid, uuid),
  public.admin_reports(boolean, int, int), public.admin_reciprocity(int) from public, anon;
grant execute on function public.accept_privacy(text), public.toggle_block(uuid), public.toggle_hide(uuid),
  public.open_post(uuid), public.report_target(text, text, uuid, uuid, uuid, uuid),
  public.admin_reports(boolean, int, int), public.admin_reciprocity(int) to authenticated;
revoke execute on function private.blocked_between(uuid, uuid), private.is_blocked(uuid) from public;
grant execute on function private.is_blocked(uuid) to authenticated;