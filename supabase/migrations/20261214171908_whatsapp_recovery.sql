-- WhatsApp como canal de verificación y recuperación. El número solo lo ve el administrador.
create table private.contacts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  whatsapp text not null check (whatsapp ~ '^[0-9]{8,15}$'),
  created_at timestamptz not null default now()
);

-- Deja solo dígitos; un celular colombiano de 10 cifras recibe el prefijo 57
create function private.normalize_phone(p text) returns text language sql immutable set search_path = '' as
$$ select case when d ~ '^3[0-9]{9}$' then '57' || d when d ~ '^[0-9]{8,15}$' then d end
   from (select regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g') as d) s $$;

create or replace function private.on_new_account() returns trigger language plpgsql security definer set search_path = '' as
$$ declare n text := private.normalize_phone(new.raw_user_meta_data->>'whatsapp');
begin
  insert into private.pending_accounts (user_id) values (new.id);
  if n is not null then insert into private.contacts (user_id, whatsapp) values (new.id, n); end if;
  return null;
end $$;

create function public.my_whatsapp() returns text language sql stable security definer set search_path = '' as
$$ select whatsapp from private.contacts where user_id = (select auth.uid()) $$;

-- Solo se puede añadir una vez: cambiarlo lo decide el administrador (evita robo de cuentas)
create function public.add_whatsapp(p_number text) returns void language plpgsql security definer set search_path = '' as
$$ declare n text := private.normalize_phone(p_number);
begin
  if auth.uid() is null then raise exception 'auth_required'; end if;
  if private.is_suspended() then raise exception 'suspended'; end if;
  if n is null then raise exception 'invalid_phone'; end if;
  insert into private.contacts (user_id, whatsapp) values (auth.uid(), n) on conflict do nothing;
end $$;

drop function public.admin_pending(int, int);
create function public.admin_pending(p_limit int default 50, p_offset int default 0)
returns table (id uuid, username text, display_name text, email text, created_at timestamptz, total_count bigint, whatsapp text)
language plpgsql stable security definer set search_path = '' as
$$ #variable_conflict use_column
begin
  perform private.require_admin();
  return query
  select pr.id, pr.username::text, pr.display_name, u.email::text, pa.created_at, count(*) over (), c.whatsapp
  from private.pending_accounts pa
  join public.profiles pr on pr.id = pa.user_id
  join auth.users u on u.id = pa.user_id
  left join private.contacts c on c.user_id = pa.user_id
  where not exists (select 1 from private.suspensions s where s.user_id = pa.user_id)
  order by pa.created_at
  limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0);
end $$;

-- Buscar a quien pide recuperar su contraseña (por usuario o correo exactos)
create function public.admin_contact(p_login text)
returns table (id uuid, username text, display_name text, email text, whatsapp text)
language plpgsql stable security definer set search_path = '' as
$$ #variable_conflict use_column
begin
  perform private.require_admin();
  return query
  select pr.id, pr.username::text, pr.display_name, u.email::text, c.whatsapp
  from public.profiles pr
  join auth.users u on u.id = pr.id
  left join private.contacts c on c.user_id = pr.id
  where lower(pr.username::text) = lower(trim(p_login)) or lower(u.email) = lower(trim(p_login));
end $$;

-- Contraseña temporal: se muestra una sola vez y cierra las sesiones abiertas
create function public.admin_set_temp_password(p_user uuid) returns text
language plpgsql security definer set search_path = '' as
$$ declare pw text := 'Sf-' || translate(encode(extensions.gen_random_bytes(9), 'base64'), '+/=', 'xyz');
begin
  perform private.require_admin();
  if exists (select 1 from private.admins where user_id = p_user) then raise exception 'forbidden'; end if;
  update auth.users set encrypted_password = extensions.crypt(pw, extensions.gen_salt('bf', 10)), updated_at = now()
  where id = p_user;
  if not found then raise exception 'not_found'; end if;
  delete from auth.sessions where user_id = p_user;
  insert into private.admin_actions (actor_id, action, target_id, reason) values (auth.uid(), 'temp_password', p_user, '');
  return pw;
end $$;

revoke execute on function private.normalize_phone(text) from public;
revoke execute on function public.my_whatsapp(), public.add_whatsapp(text), public.admin_pending(int, int),
  public.admin_contact(text), public.admin_set_temp_password(uuid) from public, anon;
grant execute on function public.my_whatsapp(), public.add_whatsapp(text), public.admin_pending(int, int),
  public.admin_contact(text), public.admin_set_temp_password(uuid) to authenticated;