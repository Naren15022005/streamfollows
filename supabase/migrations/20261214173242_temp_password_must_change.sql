-- Una contraseña temporal obliga a cambiarla antes de volver a escribir
create table private.password_changes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create function private.on_password_change() returns trigger language plpgsql security definer set search_path = '' as
$$ begin
  delete from private.password_changes where user_id = new.id;
  return null;
end $$;
create trigger password_changed after update of encrypted_password on auth.users
  for each row when (old.encrypted_password is distinct from new.encrypted_password)
  execute function private.on_password_change();

create function private.must_change_password() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from private.password_changes where user_id = (select auth.uid())) $$;
revoke execute on function private.must_change_password() from public;
grant execute on function private.must_change_password() to authenticated;

create or replace function private.require_user() returns uuid
language plpgsql security definer set search_path = '' as
$$ begin
  if auth.uid() is null then raise exception 'auth_required'; end if;
  if private.is_suspended() then raise exception 'suspended'; end if;
  if private.is_pending() then raise exception 'pending_approval'; end if;
  if private.must_change_password() then raise exception 'password_change_required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
  return auth.uid();
end $$;

alter policy update_own on public.profiles
  using (id = (select auth.uid()) and not private.is_suspended() and not private.is_pending() and not private.must_change_password());
alter policy insert_own on public.linked_accounts
  with check (user_id = (select auth.uid()) and not private.is_suspended() and not private.is_pending() and not private.must_change_password());

create or replace function public.my_account_status() returns text language sql stable security definer set search_path = '' as
$$ select case when private.is_pending() then 'pending'
               when private.must_change_password() then 'change_password'
               else 'approved' end $$;

create or replace function public.admin_set_temp_password(p_user uuid) returns text
language plpgsql security definer set search_path = '' as
$$ declare pw text := 'Sf-' || translate(encode(extensions.gen_random_bytes(9), 'base64'), '+/=', 'xyz');
begin
  perform private.require_admin();
  if exists (select 1 from private.admins where user_id = p_user) then raise exception 'forbidden'; end if;
  update auth.users set encrypted_password = extensions.crypt(pw, extensions.gen_salt('bf', 10)), updated_at = now()
  where id = p_user;
  if not found then raise exception 'not_found'; end if;
  delete from auth.sessions where user_id = p_user;
  -- después del cambio: el disparador ya limpió cualquier marca anterior
  insert into private.password_changes (user_id) values (p_user) on conflict do nothing;
  insert into private.admin_actions (actor_id, action, target_id, reason) values (auth.uid(), 'temp_password', p_user, '');
  return pw;
end $$;