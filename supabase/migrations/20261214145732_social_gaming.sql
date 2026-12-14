-- Red social gamer: seguidores, muro, perfil de jugador, emparejamiento, grupos, chat y avisos

create table public.follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  followed_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followed_id), check (follower_id <> followed_id)
);
create index on public.follows (followed_id);
alter table public.profiles add column followers_count int not null default 0, add column following_count int not null default 0;

create table public.games (
  id smallint generated always as identity primary key,
  slug text not null unique, name text not null
);
insert into public.games (slug, name) values
  ('valorant','Valorant'), ('league-of-legends','League of Legends'), ('fortnite','Fortnite'),
  ('minecraft','Minecraft'), ('counter-strike-2','Counter-Strike 2'), ('rocket-league','Rocket League'),
  ('ea-sports-fc','EA Sports FC'), ('call-of-duty-warzone','Call of Duty: Warzone'), ('free-fire','Free Fire'),
  ('roblox','Roblox'), ('apex-legends','Apex Legends'), ('dota-2','Dota 2');
create table public.gamer_profiles (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  region text not null default '' check (char_length(region) <= 40),
  languages text[] not null default '{}' check (cardinality(languages) <= 5),
  play_times text[] not null default '{}' check (play_times <@ array['morning','afternoon','night','weekend']),
  looking boolean not null default true,
  updated_at timestamptz not null default now()
);
create table public.user_games (
  user_id uuid not null references public.profiles(id) on delete cascade,
  game_id smallint not null references public.games(id) on delete cascade,
  platform text not null check (platform in ('pc','playstation','xbox','switch','mobile')),
  rank text not null default '' check (char_length(rank) <= 40),
  primary key (user_id, game_id, platform)
);
create index on public.user_games (game_id);

create table public.lfg_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  game_id smallint not null references public.games(id),
  platform text not null check (platform in ('pc','playstation','xbox','switch','mobile')),
  title text not null check (char_length(title) between 3 and 100),
  details text not null default '' check (char_length(details) <= 1000),
  slots int not null check (slots between 1 and 20),
  accepted_count int not null default 0,
  expires_at timestamptz not null,
  closed_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.lfg_posts (game_id, created_at desc);
create index on public.lfg_posts (author_id, created_at desc);
create table public.lfg_requests (
  lfg_id uuid not null references public.lfg_posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  message text not null default '' check (char_length(message) <= 280),
  status text not null default 'pending' check (status in ('pending','accepted','rejected')),
  created_at timestamptz not null default now(),
  primary key (lfg_id, user_id)
);
create index on public.lfg_requests (user_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index on public.messages (community_id, created_at desc);
create index on public.messages (author_id, created_at desc);
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null check (kind in ('comment','support','follow','lfg_request','lfg_accepted')),
  post_id uuid references public.posts(id) on delete cascade,
  lfg_id uuid references public.lfg_posts(id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index on public.notifications (user_id, created_at desc);
create index on public.notifications (actor_id);
create index on public.notifications (post_id);
create index on public.notifications (lfg_id);

create function private.notify(p_user uuid, p_actor uuid, p_kind text, p_post uuid default null, p_lfg uuid default null)
returns void language plpgsql security definer set search_path = '' as
$$ begin
  if p_user = p_actor then return; end if;
  -- salvo comentarios, repetir la misma acción no vuelve a avisar
  if p_kind <> 'comment' and exists (select 1 from public.notifications where user_id = p_user and actor_id = p_actor
      and kind = p_kind and post_id is not distinct from p_post and lfg_id is not distinct from p_lfg) then return; end if;
  insert into public.notifications (user_id, actor_id, kind, post_id, lfg_id) values (p_user, p_actor, p_kind, p_post, p_lfg);
end $$;

create function private.on_comment() returns trigger language plpgsql security definer set search_path = '' as
$$ begin
  perform private.notify((select author_id from public.posts where id = new.post_id), new.author_id, 'comment', new.post_id);
  return null;
end $$;
create trigger comments_notify after insert on public.comments for each row execute function private.on_comment();
create function private.on_support() returns trigger language plpgsql security definer set search_path = '' as
$$ begin
  perform private.notify((select author_id from public.posts where id = new.post_id), new.user_id, 'support', new.post_id);
  return null;
end $$;
create trigger supports_notify after insert on public.post_supports for each row execute function private.on_support();
create function private.on_follow() returns trigger language plpgsql security definer set search_path = '' as
$$ begin
  if tg_op = 'INSERT' then
    update public.profiles set following_count = following_count + 1 where id = new.follower_id;
    update public.profiles set followers_count = followers_count + 1 where id = new.followed_id;
    perform private.notify(new.followed_id, new.follower_id, 'follow');
  else
    update public.profiles set following_count = following_count - 1 where id = old.follower_id;
    update public.profiles set followers_count = followers_count - 1 where id = old.followed_id;
  end if;
  return null;
end $$;
create trigger follows_changed after insert or delete on public.follows for each row execute function private.on_follow();

alter table public.follows enable row level security;
alter table public.games enable row level security;
alter table public.gamer_profiles enable row level security;
alter table public.user_games enable row level security;
alter table public.lfg_posts enable row level security;
alter table public.lfg_requests enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
create policy read_all on public.follows for select using (true);
create policy read_all on public.games for select using (true);
create policy read_auth on public.gamer_profiles for select to authenticated using (true);
create policy read_auth on public.user_games for select to authenticated using (true);
create policy read_auth on public.lfg_posts for select to authenticated using (true);
create policy read_involved on public.lfg_requests for select to authenticated
  using (user_id = (select auth.uid()) or exists (select 1 from public.lfg_posts l where l.id = lfg_id and l.author_id = (select auth.uid())));
create policy read_members on public.messages for select to authenticated using (private.role_in(community_id) is not null);
create policy read_own on public.notifications for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.follows, public.games, public.gamer_profiles, public.user_games, public.lfg_posts,
  public.lfg_requests, public.messages, public.notifications from anon, authenticated;
grant select on public.follows, public.games to anon, authenticated;
grant select on public.gamer_profiles, public.user_games, public.lfg_posts, public.lfg_requests,
  public.messages, public.notifications to authenticated;

create function public.toggle_follow(p_user uuid) returns boolean language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user();
begin
  if p_user = uid then raise exception 'own_entry'; end if;
  delete from public.follows where follower_id = uid and followed_id = p_user;
  if found then return false; end if;
  if not exists (select 1 from public.profiles where id = p_user) then raise exception 'not_found'; end if;
  if (select count(*) from public.follows where follower_id = uid and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'rate_limited';
  end if;
  insert into public.follows (follower_id, followed_id) values (uid, p_user);
  return true;
end $$;

-- El muro se ejecuta con los permisos de quien consulta: RLS decide qué se ve
create function public.get_feed(p_tab text default 'for_you', p_before timestamptz default null, p_limit int default 20)
returns setof public.posts language sql stable set search_path = '' as
$$ select p.* from public.posts p
   where p.created_at < coalesce(p_before, 'infinity'::timestamptz)
     and case p_tab
       when 'following' then exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.followed_id = p.author_id)
       when 'communities' then exists (select 1 from public.memberships m where m.user_id = auth.uid() and m.community_id = p.community_id)
       else true end
   order by p.created_at desc
   limit least(greatest(p_limit, 1), 50) $$;

create function public.mark_notifications_read() returns void language plpgsql security definer set search_path = '' as
$$ begin
  update public.notifications set read_at = now() where user_id = private.require_user() and read_at is null;
end $$;

create function public.save_gamer_profile(p_region text, p_languages text[], p_play_times text[], p_looking boolean default true)
returns public.gamer_profiles language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user(); g public.gamer_profiles;
begin
  insert into public.gamer_profiles (user_id, region, languages, play_times, looking)
  values (uid, trim(coalesce(p_region, '')), coalesce(p_languages, '{}'), coalesce(p_play_times, '{}'), coalesce(p_looking, true))
  on conflict (user_id) do update set region = excluded.region, languages = excluded.languages,
    play_times = excluded.play_times, looking = excluded.looking, updated_at = now()
  returning * into g;
  return g;
end $$;
create function public.add_user_game(p_game smallint, p_platform text, p_rank text default '') returns void
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user();
begin
  if (select count(*) from public.user_games where user_id = uid) >= 30 then raise exception 'rate_limited'; end if;
  insert into public.gamer_profiles (user_id) values (uid) on conflict do nothing;
  insert into public.user_games (user_id, game_id, platform, rank) values (uid, p_game, p_platform, coalesce(p_rank, ''))
  on conflict (user_id, game_id, platform) do update set rank = excluded.rank;
end $$;
create function public.remove_user_game(p_game smallint, p_platform text) returns void
language plpgsql security definer set search_path = '' as
$$ begin
  delete from public.user_games where user_id = private.require_user() and game_id = p_game and platform = p_platform;
end $$;

-- Puntuación: juego en común 3, misma plataforma 2, misma región 2, horario e idioma 1 cada uno
create function public.match_players(p_game smallint default null, p_limit int default 20)
returns table (user_id uuid, username text, display_name text, avatar_url text, score int, shared_games text[], region text)
language sql stable set search_path = '' as
$$ with me as (select * from public.gamer_profiles g where g.user_id = auth.uid()),
   shared as (
     select o.user_id, array_agg(distinct gm.name) as games,
       (count(distinct o.game_id) * 3 + count(distinct o.game_id) filter (where o.platform = m.platform) * 2)::int as pts
     from public.user_games m
     join public.user_games o on o.game_id = m.game_id and o.user_id <> m.user_id
     join public.games gm on gm.id = o.game_id
     where m.user_id = auth.uid() and (p_game is null or m.game_id = p_game)
     group by o.user_id)
   select p.id, p.username::text, p.display_name, p.avatar_url,
     s.pts
       + coalesce((select case when g.region <> '' and lower(g.region) = lower(me.region) then 2 else 0 end from me), 0)
       + coalesce((select cardinality(array(select unnest(g.play_times) intersect select unnest(me.play_times))) from me), 0)
       + coalesce((select cardinality(array(select unnest(g.languages) intersect select unnest(me.languages))) from me), 0),
     s.games, g.region
   from shared s
   join public.gamer_profiles g on g.user_id = s.user_id and g.looking
   join public.profiles p on p.id = s.user_id
   order by 5 desc, g.updated_at desc
   limit least(greatest(p_limit, 1), 50) $$;

create function public.create_lfg(p_game smallint, p_platform text, p_title text, p_details text default '',
  p_slots int default 1, p_hours int default 24) returns public.lfg_posts
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user(); l public.lfg_posts;
begin
  if p_hours is null or p_hours not between 1 and 168 then raise exception 'invalid_duration'; end if;
  if (select count(*) from public.lfg_posts where author_id = uid and created_at > now() - interval '24 hours') >= 5 then
    raise exception 'daily_limit';
  end if;
  insert into public.lfg_posts (author_id, game_id, platform, title, details, slots, expires_at)
  values (uid, p_game, p_platform, trim(p_title), coalesce(p_details, ''), p_slots, now() + make_interval(hours => p_hours))
  returning * into l;
  return l;
end $$;
create function public.request_lfg(p_lfg uuid, p_message text default '') returns void
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user(); l public.lfg_posts;
begin
  select * into l from public.lfg_posts where id = p_lfg;
  if l.id is null then raise exception 'not_found'; end if;
  if l.author_id = uid then raise exception 'own_entry'; end if;
  if l.closed_at is not null or l.expires_at < now() or l.accepted_count >= l.slots then raise exception 'group_closed'; end if;
  if (select count(*) from public.lfg_requests where user_id = uid and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'rate_limited';
  end if;
  insert into public.lfg_requests (lfg_id, user_id, message) values (p_lfg, uid, coalesce(p_message, '')) on conflict do nothing;
  perform private.notify(l.author_id, uid, 'lfg_request', null, p_lfg);
end $$;
create function public.respond_lfg(p_lfg uuid, p_user uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user(); l public.lfg_posts;
begin
  select * into l from public.lfg_posts where id = p_lfg for update;
  if l.id is null then raise exception 'not_found'; end if;
  if l.author_id <> uid then raise exception 'forbidden'; end if;
  if p_accept and l.accepted_count >= l.slots then raise exception 'group_closed'; end if;
  update public.lfg_requests set status = case when p_accept then 'accepted' else 'rejected' end
   where lfg_id = p_lfg and user_id = p_user and status = 'pending';
  if not found then raise exception 'not_found'; end if;
  if p_accept then
    update public.lfg_posts set accepted_count = accepted_count + 1 where id = p_lfg;
    perform private.notify(p_user, uid, 'lfg_accepted', null, p_lfg);
  end if;
end $$;
create function public.close_lfg(p_lfg uuid) returns void language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user();
begin
  update public.lfg_posts set closed_at = now() where id = p_lfg and (author_id = uid or public.is_admin()) and closed_at is null;
  if not found then raise exception 'not_found'; end if;
end $$;

create function public.send_message(p_community uuid, p_body text) returns public.messages
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_member(p_community); m public.messages;
begin
  if (select count(*) from public.messages where author_id = uid and created_at > now() - interval '1 minute') >= 30 then
    raise exception 'rate_limited';
  end if;
  insert into public.messages (community_id, author_id, body) values (p_community, uid, trim(p_body)) returning * into m;
  return m;
end $$;
create function public.remove_message(p_message uuid) returns void language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user(); m public.messages;
begin
  select * into m from public.messages where id = p_message;
  if m.id is null then raise exception 'not_found'; end if;
  if m.author_id <> uid then
    if not private.is_mod(m.community_id) then raise exception 'forbidden'; end if;
    insert into public.mod_actions (community_id, actor_id, action, target_id) values (m.community_id, uid, 'remove_message', p_message);
  end if;
  delete from public.messages where id = p_message;
end $$;

revoke execute on function public.toggle_follow(uuid), public.mark_notifications_read(),
  public.save_gamer_profile(text, text[], text[], boolean), public.add_user_game(smallint, text, text),
  public.remove_user_game(smallint, text), public.match_players(smallint, int),
  public.create_lfg(smallint, text, text, text, int, int), public.request_lfg(uuid, text),
  public.respond_lfg(uuid, uuid, boolean), public.close_lfg(uuid), public.send_message(uuid, text),
  public.remove_message(uuid), public.get_feed(text, timestamptz, int) from public, anon;
grant execute on function public.toggle_follow(uuid), public.mark_notifications_read(),
  public.save_gamer_profile(text, text[], text[], boolean), public.add_user_game(smallint, text, text),
  public.remove_user_game(smallint, text), public.match_players(smallint, int),
  public.create_lfg(smallint, text, text, text, int, int), public.request_lfg(uuid, text),
  public.respond_lfg(uuid, uuid, boolean), public.close_lfg(uuid), public.send_message(uuid, text),
  public.remove_message(uuid), public.get_feed(text, timestamptz, int) to authenticated;
grant execute on function public.get_feed(text, timestamptz, int) to anon;

alter publication supabase_realtime add table public.messages, public.notifications;
