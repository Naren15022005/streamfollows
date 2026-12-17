-- Mensajes directos entre personas. Lectura por RLS (solo las dos partes), escritura por RPC.
create table public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  check (sender_id <> recipient_id)
);
create index on public.direct_messages (sender_id, recipient_id, created_at desc);
create index on public.direct_messages (recipient_id, sender_id, created_at desc);
alter table public.direct_messages enable row level security;
revoke all on public.direct_messages from anon, authenticated;
grant select on public.direct_messages to authenticated;
create policy read_own on public.direct_messages for select to authenticated
  using (sender_id = (select auth.uid()) or recipient_id = (select auth.uid()));

-- Quién puede escribirme: sin fila equivale a 'following' (solo personas que sigo)
create table public.dm_settings (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  who text not null default 'following' check (who in ('following', 'everyone', 'none'))
);
alter table public.dm_settings enable row level security;
revoke all on public.dm_settings from anon, authenticated;
grant select on public.dm_settings to authenticated;
create policy read_own on public.dm_settings for select to authenticated using (user_id = (select auth.uid()));

create function private.can_dm(f uuid, t uuid) returns boolean language sql stable security definer set search_path = '' as
$$
  select f <> t
    and exists (select 1 from public.profiles where id = t)
    and not exists (select 1 from private.pending_accounts where user_id = t)
    and not exists (select 1 from private.suspensions where user_id = t)
    and not private.blocked_between(f, t)
    and not exists (select 1 from public.dm_settings where user_id in (f, t) and who = 'none')
    and (
      exists (select 1 from public.direct_messages where sender_id = t and recipient_id = f)
      or exists (select 1 from public.dm_settings where user_id = t and who = 'everyone')
      or exists (select 1 from public.follows where follower_id = t and followed_id = f)
    )
$$;
revoke all on function private.can_dm(uuid, uuid) from public, anon, authenticated;

create function public.can_dm(p_to uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select coalesce(private.can_dm((select auth.uid()), p_to), false) $$;

create function public.set_dm_privacy(p_who text) returns void language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user();
begin
  insert into public.dm_settings (user_id, who) values (uid, p_who)
  on conflict (user_id) do update set who = excluded.who;
end $$;

create function public.send_dm(p_to uuid, p_body text) returns public.direct_messages
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user(); body_ text := trim(coalesce(p_body, '')); m public.direct_messages;
begin
  if not coalesce(private.can_dm(uid, p_to), false) then raise exception 'dm_not_allowed'; end if;
  if (select count(*) from public.direct_messages d where d.sender_id = uid and d.created_at > now() - interval '1 minute') >= 20
    then raise exception 'rate_limited'; end if;
  -- límite de conversaciones nuevas, contra el envío masivo
  if not exists (select 1 from public.direct_messages d
        where (d.sender_id = uid and d.recipient_id = p_to) or (d.sender_id = p_to and d.recipient_id = uid))
     and (select count(distinct d.recipient_id) from public.direct_messages d
        where d.sender_id = uid and d.created_at > now() - interval '24 hours') >= 30
    then raise exception 'daily_limit'; end if;
  insert into public.direct_messages (sender_id, recipient_id, body) values (uid, p_to, body_) returning * into m;
  return m;
end $$;

create function public.mark_dm_read(p_with uuid) returns void language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user();
begin
  update public.direct_messages set read_at = now() where recipient_id = uid and sender_id = p_with and read_at is null;
end $$;

-- Bandeja: una fila por persona, con el último mensaje y los no leídos
create function public.my_conversations(p_limit int default 30, p_offset int default 0)
returns table (user_id uuid, username text, display_name text, avatar_url text,
  last_body text, last_sender_id uuid, last_at timestamptz, unread bigint)
language sql stable security invoker set search_path = '' as
$$
  with mine as (
    select case when d.sender_id = (select auth.uid()) then d.recipient_id else d.sender_id end as other_id, d.*
    from public.direct_messages d
    where d.sender_id = (select auth.uid()) or d.recipient_id = (select auth.uid())
  ), latest as (
    select distinct on (other_id) other_id, body, sender_id, created_at from mine order by other_id, created_at desc, id
  )
  select p.id, p.username::text, p.display_name, p.avatar_url, l.body, l.sender_id, l.created_at,
    (select count(*) from mine u where u.other_id = l.other_id and u.sender_id = l.other_id and u.read_at is null)
  from latest l join public.profiles p on p.id = l.other_id
  where not private.is_blocked(l.other_id)
  order by l.created_at desc
  limit least(greatest(p_limit, 1), 50) offset greatest(p_offset, 0)
$$;

revoke all on function public.can_dm(uuid), public.set_dm_privacy(text), public.send_dm(uuid, text),
  public.mark_dm_read(uuid), public.my_conversations(int, int) from public, anon;
grant execute on function public.can_dm(uuid), public.set_dm_privacy(text), public.send_dm(uuid, text),
  public.mark_dm_read(uuid), public.my_conversations(int, int) to authenticated;

alter publication supabase_realtime add table public.direct_messages;