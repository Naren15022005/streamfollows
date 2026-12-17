create table public.feed_seen (
  user_id uuid not null references public.profiles(id) on delete cascade,
  post_id uuid not null references public.posts(id) on delete cascade,
  first_seen_at timestamptz not null default now(),
  primary key (user_id, post_id)
);
create index on public.feed_seen (post_id);
create index on public.feed_seen (first_seen_at);
alter table public.feed_seen enable row level security;
revoke all on public.feed_seen from anon, authenticated;
grant select on public.feed_seen to anon, authenticated;
create policy read_own on public.feed_seen for select to anon, authenticated using (user_id = (select auth.uid()));

create function public.mark_seen(p_posts uuid[]) returns void language plpgsql security definer set search_path = '' as
$$ declare uid uuid := auth.uid();
begin
  if uid is null then return; end if;
  insert into public.feed_seen (user_id, post_id)
  select uid, p.id from public.posts p where p.id = any (p_posts[1:50])
  on conflict do nothing;
end $$;
revoke execute on function public.mark_seen(uuid[]) from public, anon;
grant execute on function public.mark_seen(uuid[]) to authenticated;

drop function public.for_you_feed(int, int, text);
create function public.for_you_feed(p_limit int default 20, p_offset int default 0, p_tag text default null,
  p_seed int default null, p_since timestamptz default null)
returns setof public.posts language sql stable security invoker set search_path = '' as
$$
  with candidates as (
    select p.id, p.author_id, p.community_id, p.platform, p.created_at,
      p.like_count + p.comment_count + p.support_count as activity
    from public.posts p
    where p_tag is null or exists (select 1 from public.communities c where c.id = p.community_id and c.tags @> array[p_tag])
    order by p.created_at desc limit 500
  ), scored as (
    select x.id, x.author_id, x.created_at,
      private.affinity(x.author_id, x.community_id, x.platform) + ln(1 + x.activity) * 0.5
        - 3 * ln(1 + greatest(extract(epoch from now() - x.created_at), 0) / 43200)
        + case when p_seed is null then 0
               else (pg_catalog.hashtextextended(x.id::text, p_seed) & 1048575)::numeric / 1048575 * 5 end
        - case when exists (select 1 from public.feed_seen s where s.user_id = (select auth.uid()) and s.post_id = x.id
                 and s.first_seen_at < coalesce(p_since, now())) then 8 else 0 end as score
    from candidates x
  ), mixed as (
    select id, created_at, score - 2 * (row_number() over (partition by author_id order by score desc, id) - 1) as score
    from scored
  )
  select p.* from mixed x join public.posts p on p.id = x.id
  order by x.score desc, x.created_at desc, x.id
  limit least(greatest(p_limit, 1), 50) offset greatest(p_offset, 0)
$$;
revoke execute on function public.for_you_feed(int, int, text, int, timestamptz) from public;
grant execute on function public.for_you_feed(int, int, text, int, timestamptz) to anon, authenticated;

select cron.schedule('purge-feed-seen', '37 4 * * *',
  'delete from public.feed_seen where first_seen_at < now() - interval ''7 days''');