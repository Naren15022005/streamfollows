-- my_stats: "gastado" son solo boosts; las caducidades van en un campo aparte ("caducado").
-- El resto de la función no cambia.
create or replace function public.my_stats(p_days integer default 30, p_tz text default 'UTC'::text)
returns jsonb language plpgsql stable security definer set search_path to '' as
$function$ declare
  uid uuid := auth.uid();
  days int := least(greatest(coalesce(p_days, 30), 1), 365);
  today date; since timestamptz; before timestamptz; res jsonb;
begin
  if uid is null then raise exception 'auth_required'; end if;
  today := (now() at time zone p_tz)::date;
  since := (today - (days - 1))::timestamp at time zone p_tz;
  before := (today - (2 * days - 1))::timestamp at time zone p_tz;

  with mine as (
    select id, community_id, platform, kind, title, created_at from public.posts where author_id = uid and removed_at is null
  ), events as (
    -- lo que otras personas hicieron sobre lo mío
    select 'likes' as metric, k.created_at as at, p.community_id, p.platform, p.id as post_id
      from public.post_likes k join mine p on p.id = k.post_id where k.user_id <> uid
    union all select 'comments', c.created_at, p.community_id, p.platform, p.id
      from public.comments c join mine p on p.id = c.post_id where c.author_id <> uid and c.removed_at is null
    union all select 'supports', s.created_at, p.community_id, p.platform, p.id
      from public.post_supports s join mine p on p.id = s.post_id where s.user_id <> uid
    union all select 'supports', m.created_at, r.community_id, e.platform, null
      from public.support_marks m join public.round_entries e on e.id = m.entry_id
      join public.support_rounds r on r.id = e.round_id where e.user_id = uid and m.user_id <> uid
    union all select 'opens', o.opened_at, p.community_id, p.platform, p.id
      from public.link_opens o join mine p on p.id = o.post_id where o.user_id <> uid
    union all select 'followers', f.created_at, null, null, null from public.follows f where f.followed_id = uid
  ), recent as (
    select * from events where at >= since
  )
  select jsonb_build_object(
    'days', days,
    'totals', (select jsonb_build_object(
        'likes', count(*) filter (where metric = 'likes'), 'comments', count(*) filter (where metric = 'comments'),
        'supports', count(*) filter (where metric = 'supports'), 'opens', count(*) filter (where metric = 'opens'),
        'followers', count(*) filter (where metric = 'followers')) from recent),
    'previous', (select jsonb_build_object(
        'likes', count(*) filter (where metric = 'likes'), 'comments', count(*) filter (where metric = 'comments'),
        'supports', count(*) filter (where metric = 'supports'), 'opens', count(*) filter (where metric = 'opens'),
        'followers', count(*) filter (where metric = 'followers')) from events where at >= before and at < since),
    'all_time', (select jsonb_build_object(
        'posts', (select count(*) from mine),
        'likes', count(*) filter (where metric = 'likes'), 'comments', count(*) filter (where metric = 'comments'),
        'supports', count(*) filter (where metric = 'supports'), 'opens', count(*) filter (where metric = 'opens'),
        'followers', count(*) filter (where metric = 'followers')) from events),
    'daily', (select jsonb_agg(jsonb_build_object('day', d.day, 'likes', coalesce(x.likes, 0), 'comments', coalesce(x.comments, 0),
          'supports', coalesce(x.supports, 0), 'opens', coalesce(x.opens, 0), 'followers', coalesce(x.followers, 0)) order by d.day)
      from (select today - g as day from generate_series(0, days - 1) g) d
      left join (select (at at time zone p_tz)::date as day,
          count(*) filter (where metric = 'likes') as likes, count(*) filter (where metric = 'comments') as comments,
          count(*) filter (where metric = 'supports') as supports, count(*) filter (where metric = 'opens') as opens,
          count(*) filter (where metric = 'followers') as followers
        from recent group by 1) x on x.day = d.day),
    -- de dónde llega el apoyo
    'by_community', (select coalesce(jsonb_agg(t order by t.total desc, t.name), '[]') from (
        select c.slug, c.name, count(*) as total from recent e join public.communities c on c.id = e.community_id
        where e.metric <> 'followers' group by c.slug, c.name order by 3 desc, 2 limit 10) t),
    'by_platform', (select coalesce(jsonb_agg(t order by t.total desc, t.platform), '[]') from (
        select e.platform::text as platform, count(*) as total from recent e
        where e.platform is not null and e.metric <> 'followers' group by e.platform) t),
    'top_posts', (select coalesce(jsonb_agg(t order by t.total desc), '[]') from (
        select p.id, p.title, p.kind, count(*) as total from recent e join mine p on p.id = e.post_id
        group by p.id, p.title, p.kind order by 4 desc limit 5) t),
    'given', jsonb_build_object(
        'likes', (select count(*) from public.post_likes where user_id = uid and created_at >= since),
        'comments', (select count(*) from public.comments where author_id = uid and removed_at is null and created_at >= since),
        'supports', (select count(*) from public.post_supports where user_id = uid and created_at >= since)
          + (select count(*) from public.support_marks where user_id = uid and created_at >= since)),
    -- en milésimas, como en point_ledger. "spent" son solo boosts; "expired" son caducidades.
    'points', (select jsonb_build_object(
        'balance', coalesce(sum(amount), 0),
        'earned', coalesce(sum(amount) filter (where amount > 0 and created_at >= since), 0),
        'spent', coalesce(-sum(amount) filter (where reason = 'boost' and created_at >= since), 0),
        'expired', coalesce(-sum(amount) filter (where reason = 'expire' and created_at >= since), 0))
      from public.point_ledger where user_id = uid)
  ) into res;
  return res;
end $function$;
