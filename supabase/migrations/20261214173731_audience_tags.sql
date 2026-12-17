-- Plataforma global con etiquetas de público en comunidades y perfiles
alter table public.communities add column tags text[] not null default '{}'
  check (tags <@ array['creator','gamer']::text[] and cardinality(tags) <= 2);
alter table public.profiles add column tags text[] not null default '{}'
  check (tags <@ array['creator','gamer']::text[] and cardinality(tags) <= 2);
create index on public.communities using gin (tags);
grant update (tags) on public.profiles to authenticated;

create function public.set_community_tags(p_community uuid, p_tags text[]) returns void
language plpgsql security definer set search_path = '' as
$$ begin
  perform private.require_user();
  if not private.is_mod(p_community) then raise exception 'forbidden'; end if;
  update public.communities set tags = coalesce((select array_agg(distinct t order by t) from unnest(p_tags) t), '{}')
  where id = p_community;
  if not found then raise exception 'not_found'; end if;
end $$;
revoke execute on function public.set_community_tags(uuid, text[]) from public, anon;
grant execute on function public.set_community_tags(uuid, text[]) to authenticated;

-- get_feed admite filtrar por etiqueta; las llamadas sin p_tag siguen igual
drop function public.get_feed(text, timestamptz, int);
create function public.get_feed(p_tab text default 'for_you', p_before timestamptz default null, p_limit int default 20, p_tag text default null)
returns setof public.posts language sql stable set search_path = '' as
$$ select p.* from public.posts p
   where p.created_at < coalesce(p_before, 'infinity'::timestamptz)
     and case p_tab
       when 'following' then exists (select 1 from public.follows f where f.follower_id = auth.uid() and f.followed_id = p.author_id)
       when 'communities' then exists (select 1 from public.memberships m where m.user_id = auth.uid() and m.community_id = p.community_id)
       else true end
     and (p_tag is null or exists (select 1 from public.communities c where c.id = p.community_id and c.tags @> array[p_tag]))
   order by p.created_at desc
   limit least(greatest(p_limit, 1), 50) $$;
grant execute on function public.get_feed(text, timestamptz, int, text) to anon, authenticated;

-- Comunidades de ejemplo
update public.communities set tags = '{creator}' where is_demo;
update public.communities set tags = '{creator,gamer}' where is_demo and slug = 'streamers-en-crecimiento';