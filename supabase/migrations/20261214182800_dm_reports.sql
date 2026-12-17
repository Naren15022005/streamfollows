-- Denuncia de mensajes directos, borrado propio, contador de no leídos y cierre de reportes sin comunidad.

-- La prueba se copia en el reporte: sobrevive aunque el mensaje o la cuenta se borren (sin clave foránea)
alter table public.reports add column dm_id uuid, add column dm_snapshot jsonb;
alter table public.reports drop constraint reports_one_target;
alter table public.reports add constraint reports_one_target
  check (num_nonnulls(post_id, comment_id, message_id, user_id, dm_id) = 1 and (dm_id is null) = (dm_snapshot is null));
create index on public.reports (dm_id) where dm_id is not null;

create function public.report_dm(p_dm uuid, p_category text, p_reason text default '') returns void
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user(); m public.direct_messages; snap jsonb;
begin
  -- solo se denuncia lo recibido
  select * into m from public.direct_messages where id = p_dm and recipient_id = uid;
  if not found then raise exception 'not_found'; end if;
  if exists (select 1 from public.reports where reporter_id = uid and resolved_at is null and dm_id = p_dm)
    then raise exception 'already_reported'; end if;
  if (select count(*) from public.reports where reporter_id = uid and created_at > now() - interval '24 hours') >= 20
    then raise exception 'rate_limited'; end if;
  -- el mensaje y hasta 5 anteriores de esa conversación, como contexto
  select jsonb_build_object(
      'sender_id', m.sender_id,
      'sender_username', (select username::text from public.profiles where id = m.sender_id),
      'body', m.body,
      'context', coalesce(jsonb_agg(jsonb_build_object('from_reported', x.sender_id = m.sender_id, 'body', x.body, 'at', x.created_at)
        order by x.created_at), '[]'::jsonb))
    into snap
  from (
    select sender_id, body, created_at from public.direct_messages d
    where ((d.sender_id = m.sender_id and d.recipient_id = uid) or (d.sender_id = uid and d.recipient_id = m.sender_id))
      and d.created_at <= m.created_at and d.id <> m.id
    order by d.created_at desc limit 5
  ) x;
  insert into public.reports (reporter_id, dm_id, dm_snapshot, category, reason)
  values (uid, p_dm, snap, p_category,
    case when char_length(trim(coalesce(p_reason, ''))) >= 3 then trim(p_reason) else p_category end);
end $$;

-- Borra su autor; un administrador solo si el mensaje fue denunciado
create function public.delete_dm(p_dm uuid) returns void language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user(); s uuid;
begin
  delete from public.direct_messages d where d.id = p_dm
    and (d.sender_id = uid or (public.is_admin() and exists (select 1 from public.reports r where r.dm_id = p_dm)))
  returning d.sender_id into s;
  if s is null then raise exception 'not_found'; end if;
  if s <> uid then
    insert into private.admin_actions (actor_id, action, target_id, reason) values (uid, 'remove_dm', p_dm, '');
  end if;
end $$;

create function public.unread_dm_count() returns bigint language sql stable security invoker set search_path = '' as
$$
  select count(*) from public.direct_messages d
  where d.recipient_id = (select auth.uid()) and d.read_at is null and not private.is_blocked(d.sender_id)
$$;

-- Misma firma y columnas; el no leído pasa a calcularse en una sola pasada
create or replace function public.my_conversations(p_limit int default 30, p_offset int default 0)
returns table (user_id uuid, username text, display_name text, avatar_url text,
  last_body text, last_sender_id uuid, last_at timestamptz, unread bigint)
language sql stable security invoker set search_path = '' as
$$
  with mine as (
    select case when d.sender_id = (select auth.uid()) then d.recipient_id else d.sender_id end as other_id, d.*
    from public.direct_messages d
    where d.sender_id = (select auth.uid()) or d.recipient_id = (select auth.uid())
  ), latest as (
    select distinct on (other_id) other_id, body, sender_id, created_at,
      count(*) filter (where sender_id = other_id and read_at is null) over (partition by other_id) as unread
    from mine order by other_id, created_at desc, id
  )
  select p.id, p.username::text, p.display_name, p.avatar_url, l.body, l.sender_id, l.created_at, l.unread
  from latest l join public.profiles p on p.id = l.other_id
  where not private.is_blocked(l.other_id)
  order by l.created_at desc
  limit least(greatest(p_limit, 1), 50) offset greatest(p_offset, 0)
$$;

-- Los reportes de perfil y de mensaje directo no tienen comunidad: los cierra un administrador
create or replace function public.resolve_report(p_report uuid) returns void
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user(); c uuid;
begin
  select community_id into c from public.reports where id = p_report and resolved_at is null;
  if not found then raise exception 'not_found'; end if;
  if not coalesce(private.is_mod(c), false) then raise exception 'forbidden'; end if;
  update public.reports set resolved_at = now() where id = p_report;
  if c is null then
    insert into private.admin_actions (actor_id, action, target_id, reason) values (uid, 'resolve_report', p_report, '');
  else
    insert into public.mod_actions (community_id, actor_id, action, target_id)
    values (c, uid, 'resolve_report', p_report);
  end if;
end $$;

drop function public.admin_reports(boolean, int, int);
create function public.admin_reports(p_open_only boolean default true, p_limit int default 20, p_offset int default 0)
returns table (id uuid, reason text, created_at timestamptz, resolved_at timestamptz, community_slug text,
  community_name text, reporter_username text, post_id uuid, comment_id uuid, content text, author_id uuid,
  author_username text, content_removed boolean, total_count bigint, category text, message_id uuid, user_id uuid,
  dm_id uuid, context jsonb)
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
    count(*) over (), r.category, r.message_id, r.user_id, r.dm_id, r.dm_snapshot->'context'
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

revoke all on function public.report_dm(uuid, text, text), public.delete_dm(uuid), public.unread_dm_count(),
  public.admin_reports(boolean, int, int) from public, anon;
grant execute on function public.report_dm(uuid, text, text), public.delete_dm(uuid), public.unread_dm_count(),
  public.admin_reports(boolean, int, int) to authenticated;