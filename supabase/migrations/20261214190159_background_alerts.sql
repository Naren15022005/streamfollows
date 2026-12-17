-- Las alertas por red dejan de enviarse dentro de la publicación: se encolan y las manda pg_cron.
create table private.alert_queue (
  post_id uuid primary key references public.posts(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index on private.alert_queue (created_at);

create function private.send_platform_alerts(p_post uuid) returns void language plpgsql security definer set search_path = '' as
$$ declare p public.posts; open_community boolean;
begin
  select * into p from public.posts where id = p_post and removed_at is null;
  if not found then return; end if;
  select visibility = 'public' into open_community from public.communities where id = p.community_id;
  insert into public.notifications (user_id, actor_id, kind, post_id)
  select u.user_id, p.author_id, 'platform_post', p.id
  from (select user_id from public.linked_accounts where platform = p.platform
        union select author_id from public.posts where platform = p.platform and removed_at is null) u
  where u.user_id <> p.author_id
    and (open_community or exists (select 1 from public.memberships m where m.community_id = p.community_id and m.user_id = u.user_id))
    and not exists (select 1 from public.community_bans b where b.community_id = p.community_id and b.user_id = u.user_id)
    and not exists (select 1 from private.suspensions s where s.user_id = u.user_id)
    and not exists (select 1 from public.alert_settings a where a.user_id = u.user_id and not a.platform_alerts)
    and not private.blocked_between(u.user_id, p.author_id)
    and not exists (select 1 from public.notifications n where n.user_id = u.user_id and n.actor_id = p.author_id
          and n.kind = 'platform_post' and n.created_at > now() - interval '24 hours')
    and (select count(*) from public.notifications n where n.user_id = u.user_id
          and n.kind = 'platform_post' and n.created_at > now() - interval '24 hours') < 10
  limit 500;
end $$;

create function private.process_alerts(p_batch int default 100) returns int language plpgsql security definer set search_path = '' as
$$ declare q record; done int := 0;
begin
  for q in select post_id from private.alert_queue order by created_at limit p_batch for update skip locked loop
    -- un fallo no debe atascar la cola
    begin
      perform private.send_platform_alerts(q.post_id);
    exception when others then
      raise warning 'alerta de % descartada: %', q.post_id, sqlerrm;
    end;
    delete from private.alert_queue where post_id = q.post_id;
    done := done + 1;
  end loop;
  return done;
end $$;

revoke all on function private.send_platform_alerts(uuid), private.process_alerts(int) from public, anon, authenticated;

create or replace function private.on_platform_post() returns trigger language plpgsql security definer set search_path = '' as
$$ begin
  if new.platform is not null and new.kind <> 'discussion' then
    insert into private.alert_queue (post_id) values (new.id);
  end if;
  return null;
end $$;

do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('process-alerts', '* * * * *', 'select private.process_alerts()');
  end if;
end $$;