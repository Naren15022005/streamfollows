-- Endurecimiento tras la auditoría del 2026-12-14

revoke execute on function public.is_admin() from anon;

-- Serializa las escrituras de cada usuario: los límites se cuentan sin carreras
create or replace function private.require_user() returns uuid
language plpgsql volatile security definer set search_path = '' as
$$ begin
  if auth.uid() is null then raise exception 'auth_required'; end if;
  if private.is_suspended() then raise exception 'suspended'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
  return auth.uid();
end $$;
alter function private.require_member(uuid) volatile;

alter table public.community_invites add column created_at timestamptz not null default now();

create or replace function public.create_invite(p_community uuid) returns text
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_member(p_community); v_code text;
begin
  if not private.is_mod(p_community) then raise exception 'forbidden'; end if;
  if (select count(*) from public.community_invites where created_by = uid and created_at > now() - interval '24 hours') >= 20 then
    raise exception 'rate_limited';
  end if;
  insert into public.community_invites (community_id, created_by) values (p_community, uid) returning code into v_code;
  return v_code;
end $$;

create or replace function public.report_content(p_reason text, p_post uuid default null, p_comment uuid default null)
returns void
language plpgsql security definer set search_path = '' as
$$ declare uid uuid; c uuid;
begin
  if num_nonnulls(p_post, p_comment) <> 1 then raise exception 'invalid_target'; end if;
  if p_post is not null then
    select community_id into c from public.posts where id = p_post;
  else
    select po.community_id into c from public.comments cm
      join public.posts po on po.id = cm.post_id where cm.id = p_comment;
  end if;
  if c is null then raise exception 'not_found'; end if;
  uid := private.require_member(c);
  if exists (select 1 from public.reports where reporter_id = uid and resolved_at is null
             and (post_id = p_post or comment_id = p_comment)) then
    raise exception 'already_reported';
  end if;
  if (select count(*) from public.reports where reporter_id = uid and created_at > now() - interval '24 hours') >= 20 then
    raise exception 'rate_limited';
  end if;
  insert into public.reports (community_id, reporter_id, post_id, comment_id, reason)
  values (c, uid, p_post, p_comment, p_reason);
end $$;

-- Las comunidades de ejemplo se marcan con una columna, no dentro del texto
alter table public.communities add column is_demo boolean not null default false;
update public.communities c set is_demo = true, description = replace(c.description, ' (Datos de ejemplo)', '')
 where c.created_by in (select id from auth.users where email like '%@demo.streamfollows.invalid');

-- Borrado de la propia cuenta y sus datos
create function public.delete_my_account(p_confirm text) returns void
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := auth.uid(); c uuid; heir uuid;
begin
  if uid is null then raise exception 'auth_required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 0));
  if not exists (select 1 from public.profiles where id = uid and lower(username::text) = lower(p_confirm)) then
    raise exception 'confirmation_required';
  end if;
  if exists (select 1 from private.admins where user_id = uid) then raise exception 'forbidden'; end if;
  -- Las comunidades propias pasan al moderador o miembro más antiguo; si no queda nadie, se eliminan
  for c in select community_id from public.memberships where user_id = uid and role = 'owner' loop
    select user_id into heir from public.memberships where community_id = c and user_id <> uid
      order by (role = 'mod') desc, joined_at limit 1;
    if heir is null then
      delete from public.communities where id = c;
    else
      update public.memberships set role = 'owner' where community_id = c and user_id = heir;
    end if;
  end loop;
  delete from auth.users where id = uid;
end $$;
revoke execute on function public.delete_my_account(text) from public, anon;
grant execute on function public.delete_my_account(text) to authenticated;
