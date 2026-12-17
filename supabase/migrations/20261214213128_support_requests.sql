create table private.support_requests (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  user_id uuid references auth.users(id) on delete cascade,
  kind text not null check (kind in ('access', 'security', 'other')),
  login text not null default '',
  message text not null,
  resolved_at timestamptz,
  resolved_by uuid references auth.users(id) on delete set null
);
create index on private.support_requests (at desc);
create index on private.support_requests (user_id, at desc);
create index on private.support_requests (resolved_by);
alter table private.support_requests enable row level security;

create function public.send_support(p_kind text, p_message text, p_login text default '')
returns void language plpgsql security definer set search_path = '' as
$$ declare uid uuid := auth.uid(); body text := btrim(coalesce(p_message, ''));
  who text := lower(btrim(coalesce(p_login, '')));
begin
  if p_kind is null or p_kind not in ('access', 'security', 'other') then raise exception 'invalid_input'; end if;
  if char_length(body) < 10 or char_length(body) > 1000 or char_length(who) > 120 then raise exception 'invalid_input'; end if;
  if uid is null and p_kind = 'access' and who = '' then raise exception 'invalid_input'; end if;
  perform pg_advisory_xact_lock(hashtextextended('support:' || coalesce(uid::text, 'anon'), 0));
  if uid is not null then
    if (select count(*) from private.support_requests where user_id = uid and at > now() - interval '1 day') >= 5 then
      raise exception 'rate_limited'; end if;
    select username::text into who from public.profiles where id = uid;
  elsif (select count(*) from private.support_requests where user_id is null and at > now() - interval '1 hour') >= 30
     or (who <> '' and (select count(*) from private.support_requests
           where user_id is null and login = who and at > now() - interval '1 day') >= 3) then
    raise exception 'rate_limited';
  end if;
  insert into private.support_requests (user_id, kind, login, message) values (uid, p_kind, coalesce(who, ''), body);
end $$;
revoke execute on function public.send_support(text, text, text) from public;
grant execute on function public.send_support(text, text, text) to anon, authenticated;

create function public.admin_support(p_open_only boolean default true, p_limit int default 50, p_offset int default 0)
returns table (id bigint, at timestamptz, kind text, login text, signed_in boolean, message text, resolved_at timestamptz, total bigint)
language plpgsql security definer set search_path = '' as
$$ begin
  perform private.require_admin();
  return query
    select s.id, s.at, s.kind, s.login, s.user_id is not null, s.message, s.resolved_at, count(*) over ()
    from private.support_requests s
    where not coalesce(p_open_only, true) or s.resolved_at is null
    order by s.at desc, s.id desc
    limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
end $$;
revoke execute on function public.admin_support(boolean, int, int) from public, anon;
grant execute on function public.admin_support(boolean, int, int) to authenticated;

create function public.admin_close_support(p_id bigint)
returns void language plpgsql security definer set search_path = '' as
$$ begin
  perform private.require_admin();
  update private.support_requests set resolved_at = now(), resolved_by = auth.uid()
  where id = p_id and resolved_at is null;
  if not found then raise exception 'not_found'; end if;
end $$;
revoke execute on function public.admin_close_support(bigint) from public, anon;
grant execute on function public.admin_close_support(bigint) to authenticated;

select cron.schedule('purge-support', '27 4 * * *',
  'delete from private.support_requests where resolved_at < now() - interval ''90 days''');