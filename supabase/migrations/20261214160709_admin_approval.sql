-- Aprobación de cuentas por el administrador (en lugar de confirmación por correo)
create table private.pending_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create function private.on_new_account() returns trigger language plpgsql security definer set search_path = '' as
$$ begin
  insert into private.pending_accounts (user_id) values (new.id);
  return null;
end $$;
create trigger mark_pending after insert on auth.users for each row execute function private.on_new_account();

create function private.is_pending() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from private.pending_accounts where user_id = (select auth.uid())) $$;
revoke execute on function private.is_pending() from public;
grant execute on function private.is_pending() to authenticated;

-- Toda escritura por RPC pasa por aquí
create or replace function private.require_user() returns uuid
language plpgsql security definer set search_path = '' as
$$ begin
  if auth.uid() is null then raise exception 'auth_required'; end if;
  if private.is_suspended() then raise exception 'suspended'; end if;
  if private.is_pending() then raise exception 'pending_approval'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
  return auth.uid();
end $$;

-- Escrituras directas sobre tablas
alter policy update_own on public.profiles
  using (id = (select auth.uid()) and not private.is_suspended() and not private.is_pending());
alter policy insert_own on public.linked_accounts
  with check (user_id = (select auth.uid()) and not private.is_suspended() and not private.is_pending());

create function public.my_account_status() returns text language sql stable security definer set search_path = '' as
$$ select case when private.is_pending() then 'pending' else 'approved' end $$;

create function public.admin_pending(p_limit int default 50, p_offset int default 0)
returns table (id uuid, username text, display_name text, email text, created_at timestamptz, total_count bigint)
language plpgsql stable security definer set search_path = '' as
$$ #variable_conflict use_column
begin
  perform private.require_admin();
  return query
  select pr.id, pr.username::text, pr.display_name, u.email::text, pa.created_at, count(*) over ()
  from private.pending_accounts pa
  join public.profiles pr on pr.id = pa.user_id
  join auth.users u on u.id = pa.user_id
  where not exists (select 1 from private.suspensions s where s.user_id = pa.user_id)
  order by pa.created_at
  limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0);
end $$;

create function public.admin_approve_user(p_user uuid) returns void language plpgsql security definer set search_path = '' as
$$ begin
  perform private.require_admin();
  delete from private.pending_accounts where user_id = p_user;
  if not found then raise exception 'not_found'; end if;
  insert into private.admin_actions (actor_id, action, target_id, reason) values (auth.uid(), 'approve_user', p_user, '');
end $$;

revoke execute on function public.my_account_status(), public.admin_pending(int, int), public.admin_approve_user(uuid) from public, anon;
grant execute on function public.my_account_status(), public.admin_pending(int, int), public.admin_approve_user(uuid) to authenticated;