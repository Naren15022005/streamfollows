create table private.client_errors (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  at timestamptz not null default now(),
  message text not null,
  path text not null default '',
  detail text not null default ''
);
create index on private.client_errors (user_id, at desc);
create index on private.client_errors (at desc);
alter table private.client_errors enable row level security;

create function public.log_client_error(p_message text, p_path text default '', p_detail text default '')
returns void language plpgsql security definer set search_path = '' as
$$ declare uid uuid := auth.uid();
begin
  if uid is null or coalesce(btrim(p_message), '') = '' then return; end if;
  perform pg_advisory_xact_lock(hashtextextended('err:' || uid::text, 0));
  if (select count(*) from private.client_errors where user_id = uid and at > now() - interval '1 hour') >= 20 then return; end if;
  insert into private.client_errors (user_id, message, path, detail)
  values (uid, left(p_message, 500), left(split_part(split_part(coalesce(p_path, ''), '?', 1), '#', 1), 200),
    left(coalesce(p_detail, ''), 2000));
end $$;
revoke execute on function public.log_client_error(text, text, text) from public, anon;
grant execute on function public.log_client_error(text, text, text) to authenticated;

create function public.admin_errors(p_limit int default 50)
returns table (id bigint, at timestamptz, username text, message text, path text, detail text)
language plpgsql security definer set search_path = '' as
$$ begin
  perform private.require_admin();
  return query
    select e.id, e.at, p.username::text, e.message, e.path, e.detail
    from private.client_errors e left join public.profiles p on p.id = e.user_id
    order by e.at desc, e.id desc limit least(greatest(p_limit, 1), 200);
end $$;
revoke execute on function public.admin_errors(int) from public, anon;
grant execute on function public.admin_errors(int) to authenticated;

select cron.schedule('purge-client-errors', '17 4 * * *',
  'delete from private.client_errors where at < now() - interval ''30 days''');