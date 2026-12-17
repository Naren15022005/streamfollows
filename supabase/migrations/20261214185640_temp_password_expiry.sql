-- Las contraseñas temporales vencen a las 24 horas: se anulan y se cierran las sesiones.
-- Los administradores quedan fuera, para no dejar la plataforma sin acceso.
create function private.expire_temp_passwords() returns int language plpgsql security definer set search_path = '' as
$$ declare ids uuid[];
begin
  select array_agg(c.user_id) into ids from private.password_changes c
  where c.created_at < now() - interval '24 hours'
    and not exists (select 1 from private.admins a where a.user_id = c.user_id);
  if ids is null then return 0; end if;
  -- el disparador de auth.users limpia la marca al cambiar la contraseña
  update auth.users set encrypted_password = extensions.crypt(encode(extensions.gen_random_bytes(24), 'base64'),
    extensions.gen_salt('bf', 10)), updated_at = now() where id = any(ids);
  delete from auth.sessions where user_id = any(ids);
  return cardinality(ids);
end $$;
revoke all on function private.expire_temp_passwords() from public, anon, authenticated;

-- pg_cron no existe en la base local de pruebas
do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('expire-temp-passwords', '*/15 * * * *', 'select private.expire_temp_passwords()');
  end if;
end $$;