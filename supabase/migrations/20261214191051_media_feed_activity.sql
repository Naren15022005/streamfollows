-- Imágenes (almacenamiento privado), muro por afinidad y "Mi actividad".

-- ───────── Imágenes ─────────
-- Privado: se entrega con URL firmada y solo si quien la pide puede ver la publicación o el perfil
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', false, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

alter table public.posts add column image_path text
  check (image_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(webp|jpg|png)$');
alter table public.profiles add column avatar_path text
  check (avatar_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.(webp|jpg|png)$');
create unique index on public.posts (image_path) where image_path is not null;
create unique index on public.profiles (avatar_path) where avatar_path is not null;

create function private.can_upload() returns boolean language sql stable security definer set search_path = '' as
$$
  select not private.is_suspended() and not private.is_pending() and not private.must_change_password()
    and (select count(*) from storage.objects o where o.bucket_id = 'media'
      and o.name like (select auth.uid())::text || '/%' and o.created_at > now() - interval '24 hours') < 40
$$;
revoke all on function private.can_upload() from public, anon;
grant execute on function private.can_upload() to authenticated;

create policy media_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = (select auth.uid())::text and private.can_upload());
create policy media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'media' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin()));
create policy media_read_own on storage.objects for select to authenticated
  using (bucket_id = 'media' and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin()));
-- las subconsultas aplican el RLS de quien pide: lo retirado, privado u oculto deja de verse
create policy media_read_visible on storage.objects for select to anon, authenticated
  using (bucket_id = 'media' and (
    exists (select 1 from public.posts p where p.image_path = objects.name and p.removed_at is null)
    or exists (select 1 from public.profiles pr where pr.avatar_path = objects.name)));

-- Solo se puede usar un archivo propio: enlazar uno ajeno expondría imágenes privadas
create function private.own_upload(p_path text) returns boolean language sql stable security definer set search_path = '' as
$$
  select p_path like (select auth.uid())::text || '/%'
    and exists (select 1 from storage.objects where bucket_id = 'media' and name = p_path)
$$;
revoke all on function private.own_upload(text) from public, anon, authenticated;

create function public.set_post_image(p_post uuid, p_path text) returns void
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user();
begin
  if not coalesce(private.own_upload(p_path), false) then raise exception 'forbidden'; end if;
  update public.posts set image_path = p_path
  where id = p_post and author_id = uid and removed_at is null and image_path is null
    and created_at > now() - interval '15 minutes';
  if not found then raise exception 'forbidden'; end if;
end $$;

create function public.set_avatar(p_path text) returns void language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user();
begin
  if p_path is not null and not coalesce(private.own_upload(p_path), false) then raise exception 'forbidden'; end if;
  update public.profiles set avatar_path = p_path where id = uid;
end $$;

-- El panel necesita ver la imagen denunciada
drop function public.admin_reports(boolean, int, int);
create function public.admin_reports(p_open_only boolean default true, p_limit int default 20, p_offset int default 0)
returns table (id uuid, reason text, created_at timestamptz, resolved_at timestamptz, community_slug text,
  community_name text, reporter_username text, post_id uuid, comment_id uuid, content text, author_id uuid,
  author_username text, content_removed boolean, total_count bigint, category text, message_id uuid, user_id uuid,
  dm_id uuid, context jsonb, image_path text)
language plpgsql stable security definer set search_path = '' as
$$ #variable_conflict use_column
begin
  perform private.require_admin();
  return query
  select r.id, r.reason, r.created_at, r.resolved_at, c.slug, c.name, rp.username::text,
    r.post_id, r.comment_id, left(coalesce(cm.body, p.title, m.body, r.dm_snapshot->>'body', a.bio), 300),
    coalesce(a.id, (r.dm_snapshot->>'sender_id')::uuid), coalesce(a.username::text, r.dm_snapshot->>'sender_username'),
    coalesce(cm.removed_at, p.removed_at) is not null
      or (r.dm_id is not null and not exists (select 1 from public.direct_messages d where d.id = r.dm_id)),
    count(*) over (), r.category, r.message_id, r.user_id, r.dm_id, r.dm_snapshot->'context',
    case when r.post_id is not null then p.image_path when r.user_id is not null then a.avatar_path end
  from public.reports r
  left join public.communities c on c.id = r.community_id
  join public.profiles rp on rp.id = r.reporter_id
  left join public.posts p on p.id = r.post_id
  left join public.comments cm on cm.id = r.comment_id
  left join public.messages m on m.id = r.message_id
  left join public.profiles a on a.id = coalesce(cm.author_id, p.author_id, m.author_id,
    (r.dm_snapshot->>'sender_id')::uuid, r.user_id)
  where not p_open_only or r.resolved_at is null
  order by r.created_at desc
  limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0);
end $$;

-- ───────── Muro "Para ti" ─────────
-- Gustos de quien mira: solo usa sus propios datos. No premia lo que otros hagan por él.
create function private.affinity(p_author uuid, p_community uuid, p_platform public.platform)
returns numeric language sql stable security definer set search_path = '' as
$$
  select
    case when exists (select 1 from public.follows f where f.follower_id = me.uid and f.followed_id = p_author) then 3 else 0 end
    + case when exists (select 1 from public.memberships m join public.communities c on c.id = m.community_id
          where m.user_id = me.uid and m.community_id = p_community and c.slug <> 'social') then 2 else 0 end
    + case when exists (select 1 from public.communities c join public.profiles pr on pr.tags && c.tags
          where c.id = p_community and pr.id = me.uid) then 1 else 0 end
    + case when p_platform is not null and exists (select 1 from public.linked_accounts l
          where l.user_id = me.uid and l.platform = p_platform) then 1 else 0 end
    + least(3,
        (select count(*) from public.post_likes k join public.posts p on p.id = k.post_id
          where k.user_id = me.uid and p.author_id = p_author and k.created_at > now() - interval '30 days')
      + (select count(*) from public.post_supports s join public.posts p on p.id = s.post_id
          where s.user_id = me.uid and p.author_id = p_author and s.created_at > now() - interval '30 days'))
  from (select auth.uid() as uid) me
$$;
revoke all on function private.affinity(uuid, uuid, public.platform) from public;
grant execute on function private.affinity(uuid, uuid, public.platform) to anon, authenticated;

create function public.for_you_feed(p_limit int default 20, p_offset int default 0, p_tag text default null)
returns setof public.posts language sql stable security invoker set search_path = '' as
$$
  with candidates as (
    select p.id, p.author_id, p.community_id, p.platform, p.created_at,
      p.like_count + p.comment_count + p.support_count as activity
    from public.posts p
    where p_tag is null or exists (select 1 from public.communities c where c.id = p.community_id and c.tags @> array[p_tag])
    order by p.created_at desc limit 500
  ), scored as (
    -- cada 12 horas de antigüedad restan un punto
    select id, author_id, created_at,
      private.affinity(author_id, community_id, platform) + ln(1 + activity) * 0.5
        - extract(epoch from now() - created_at) / 43200 as score
    from candidates
  ), mixed as (
    -- que un mismo autor no llene el muro
    select id, created_at, score - 2 * (row_number() over (partition by author_id order by score desc, id) - 1) as score
    from scored
  )
  select p.* from mixed x join public.posts p on p.id = x.id
  order by x.score desc, x.created_at desc, x.id
  limit least(greatest(p_limit, 1), 50) offset greatest(p_offset, 0)
$$;

-- ───────── Mi actividad ─────────
-- Se arma con lo ya guardado; el RLS deja sin título lo que ya no se puede ver
create function public.my_activity(p_before timestamptz default null, p_limit int default 30)
returns table (kind text, at timestamptz, post_id uuid, title text, user_id uuid, username text,
  community_slug text, community_name text)
language sql stable security invoker set search_path = '' as
$$
  with mine as (
    select 'post' as kind, created_at as at, id as post_id, null::uuid as user_id, null::uuid as community_id
      from public.posts where author_id = (select auth.uid())
    union all select 'comment', created_at, post_id, null, null from public.comments where author_id = (select auth.uid())
    union all select 'like', created_at, post_id, null, null from public.post_likes where user_id = (select auth.uid())
    union all select 'support', created_at, post_id, null, null from public.post_supports where user_id = (select auth.uid())
    union all select 'follow', created_at, null, followed_id, null from public.follows where follower_id = (select auth.uid())
    union all select 'join', joined_at, null, null, community_id from public.memberships where user_id = (select auth.uid())
  )
  select m.kind, m.at, m.post_id, p.title, m.user_id, u.username::text, c.slug, c.name
  from mine m
  left join public.posts p on p.id = m.post_id
  left join public.profiles u on u.id = m.user_id
  left join public.communities c on c.id = coalesce(m.community_id, p.community_id)
  where m.at < coalesce(p_before, 'infinity'::timestamptz)
  order by m.at desc
  limit least(greatest(p_limit, 1), 100)
$$;

revoke all on function public.set_post_image(uuid, text), public.set_avatar(text), public.admin_reports(boolean, int, int),
  public.my_activity(timestamptz, int) from public, anon;
grant execute on function public.set_post_image(uuid, text), public.set_avatar(text), public.admin_reports(boolean, int, int),
  public.my_activity(timestamptz, int) to authenticated;
grant execute on function public.for_you_feed(int, int, text) to anon, authenticated;