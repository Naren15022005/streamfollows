alter table public.communities drop constraint communities_tags_check, add constraint communities_tags_check
  check (tags <@ array['creator','gamer','video','music','live','art','podcast','tech','education','design']::text[] and cardinality(tags) <= 3);
alter table public.profiles drop constraint profiles_tags_check, add constraint profiles_tags_check
  check (tags <@ array['creator','gamer','video','music','live','art','podcast','tech','education','design']::text[] and cardinality(tags) <= 3);

update public.communities set tags = '{creator,music}' where is_demo and slug = 'musica-independiente';
update public.communities set tags = '{creator,video}' where is_demo and slug = 'creadores-de-video';
update public.communities set tags = '{creator,gamer,live}' where is_demo and slug = 'streamers-en-crecimiento';

create function private.community_score(p_community uuid) returns numeric
language sql stable security definer set search_path = '' as
$$
  select
    2 * (select count(*) from unnest(c.tags) t where t = any (coalesce((select tags from public.profiles where id = me.uid), '{}')))
    + (select count(*) from unnest(c.tags) t where exists (
        select 1 from public.memberships m join public.communities mine on mine.id = m.community_id
        where m.user_id = me.uid and mine.slug <> 'social' and mine.tags @> array[t]))
    + least(5, (select count(*) from public.memberships m join public.follows f on f.followed_id = m.user_id
        where m.community_id = c.id and f.follower_id = me.uid)) * 1.5
    + least(5, (select count(*) from public.post_likes k join public.posts p on p.id = k.post_id
          where k.user_id = me.uid and p.community_id = c.id)
        + (select count(*) from public.comments k join public.posts p on p.id = k.post_id
          where k.author_id = me.uid and p.community_id = c.id))
    + ln(1 + greatest(c.member_count, 0)) * 0.5
    + ln(1 + (select count(*) from public.posts p where p.community_id = c.id and p.removed_at is null
        and p.created_at > now() - interval '7 days'))
    + case when c.created_at > now() - interval '14 days' then 1 else 0 end
  from public.communities c, (select auth.uid() as uid) me
  where c.id = p_community
$$;
revoke execute on function private.community_score(uuid) from public;
grant execute on function private.community_score(uuid) to anon, authenticated;

create function public.suggest_communities(p_tag text default null, p_limit int default 10, p_offset int default 0)
returns setof public.communities language sql stable security invoker set search_path = '' as
$$
  select c.* from public.communities c
  where c.slug <> 'social'
    and (p_tag is null or c.tags @> array[p_tag])
    and not exists (select 1 from public.memberships m where m.community_id = c.id and m.user_id = (select auth.uid()))
  order by private.community_score(c.id) desc, c.created_at desc, c.id
  limit least(greatest(p_limit, 1), 50) offset greatest(p_offset, 0)
$$;
revoke execute on function public.suggest_communities(text, int, int) from public;
grant execute on function public.suggest_communities(text, int, int) to anon, authenticated;