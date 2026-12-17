-- Espacio Social: publicaciones libres, me gusta y sugerencias de personas
insert into public.communities (slug, name, description, tags)
values ('social', 'Social', 'Lo que cada quien está pensando.', '{creator,gamer}');

insert into public.memberships (community_id, user_id)
select c.id, p.id from public.communities c cross join public.profiles p where c.slug = 'social'
on conflict do nothing;

create function private.join_social() returns trigger language plpgsql security definer set search_path = '' as
$$ begin
  insert into public.memberships (community_id, user_id)
  select id, new.id from public.communities where slug = 'social' on conflict do nothing;
  return null;
end $$;
create trigger join_social after insert on public.profiles for each row execute function private.join_social();

create function public.publish_thought(p_body text) returns public.posts
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user(); s uuid; txt text := trim(coalesce(p_body, '')); r public.posts;
begin
  select id into s from public.communities where slug = 'social';
  if exists (select 1 from public.community_bans where community_id = s and user_id = uid) then raise exception 'banned'; end if;
  if char_length(txt) < 3 then raise exception 'title_too_short'; end if;
  if char_length(txt) > 2000 then raise exception 'text_too_long'; end if;
  if (select count(*) from public.posts where author_id = uid and community_id = s and created_at > now() - interval '10 minutes') >= 5 then
    raise exception 'rate_limited';
  end if;
  if (select count(*) from public.posts where author_id = uid and community_id = s and created_at > now() - interval '24 hours') >= 30 then
    raise exception 'daily_limit';
  end if;
  insert into public.memberships (community_id, user_id) values (s, uid) on conflict do nothing;
  insert into public.posts (community_id, author_id, kind, title, body)
  values (s, uid, 'discussion', rpad(left(regexp_replace(txt, '\s+', ' ', 'g'), 140), 3, '.'), txt)
  returning * into r;
  return r;
end $$;

-- Me gusta: sin puntos ni requisitos
alter table public.posts add column like_count integer not null default 0;
create table public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index on public.post_likes (user_id, created_at desc);
create function private.count_likes() returns trigger language plpgsql security definer set search_path = '' as
$$ begin
  if tg_op = 'INSERT' then update public.posts set like_count = like_count + 1 where id = new.post_id;
  else update public.posts set like_count = like_count - 1 where id = old.post_id; end if;
  return null;
end $$;
create trigger likes_count after insert or delete on public.post_likes for each row execute function private.count_likes();
alter table public.post_likes enable row level security;
create policy read_own on public.post_likes for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.post_likes from anon, authenticated;
grant select on public.post_likes to authenticated;

create function public.toggle_like(p_post uuid) returns boolean language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user(); p public.posts;
begin
  delete from public.post_likes where post_id = p_post and user_id = uid;
  if found then return false; end if;
  select * into p from public.posts where id = p_post and removed_at is null;
  if p.id is null or not private.can_read(p.community_id) then raise exception 'not_found'; end if;
  if private.blocked_between(uid, p.author_id) then raise exception 'blocked'; end if;
  if (select count(*) from public.post_likes where user_id = uid and created_at > now() - interval '1 minute') >= 60 then
    raise exception 'rate_limited';
  end if;
  insert into public.post_likes (post_id, user_id) values (p_post, uid) on conflict do nothing;
  return true;
end $$;

-- A quién seguir: comunidades, redes y etiquetas en común
create function public.suggest_people(p_limit int default 10)
returns table (id uuid, username text, display_name text, avatar_url text, tags text[], followers_count integer,
  shared_communities bigint, shared_networks bigint)
language sql stable security definer set search_path = '' as
$$ with me as (select (select auth.uid()) as uid)
   select p.id, p.username::text, p.display_name, p.avatar_url, p.tags, p.followers_count, sc.n, sn.n
   from me
   join public.profiles p on p.id <> me.uid
   left join public.profiles mine on mine.id = me.uid
   cross join lateral (select count(*) as n from public.memberships a
       join public.memberships b on b.community_id = a.community_id and b.user_id = me.uid
       join public.communities c on c.id = a.community_id and c.slug <> 'social' and c.visibility = 'public'
       where a.user_id = p.id) sc
   cross join lateral (select count(*) as n from public.linked_accounts x
       join public.linked_accounts y on y.platform = x.platform and y.user_id = me.uid where x.user_id = p.id) sn
   where me.uid is not null
     and not exists (select 1 from public.follows f where f.follower_id = me.uid and f.followed_id = p.id)
     and not private.blocked_between(me.uid, p.id)
     and not exists (select 1 from private.pending_accounts w where w.user_id = p.id)
     and not exists (select 1 from private.suspensions s where s.user_id = p.id)
   order by sc.n * 2 + sn.n * 2 + case when p.tags && mine.tags then 1 else 0 end desc, p.followers_count desc, p.created_at desc
   limit least(greatest(p_limit, 1), 30) $$;

revoke execute on function public.publish_thought(text), public.toggle_like(uuid), public.suggest_people(int) from public, anon;
grant execute on function public.publish_thought(text), public.toggle_like(uuid), public.suggest_people(int) to authenticated;