-- Apoyar exige haber abierto el enlace. El cliente espera 20 s; aquí se toleran 2 s de desfase.
-- Sin sesión (semillas y mantenimiento) no se aplica.
create function private.guard_support_open() returns trigger language plpgsql security definer set search_path = '' as
$$ begin
  if auth.uid() is not null and not exists (select 1 from public.link_opens
       where user_id = new.user_id and post_id = new.post_id and opened_at <= now() - interval '18 seconds') then
    raise exception 'open_first';
  end if;
  return new;
end $$;
create trigger guard_open before insert on public.post_supports for each row execute function private.guard_support_open();

-- Un registro desde la web (trae username) sin autorización de datos se rechaza.
-- Las cuentas creadas desde el panel no traen username y aceptan al entrar.
create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as
$$ declare wanted text := new.raw_user_meta_data->>'username'; v text := new.raw_user_meta_data->>'privacy_version';
begin
  if wanted is not null and coalesce(char_length(v), 0) not between 1 and 20 then
    raise exception 'consent_required';
  end if;
  if wanted is null or wanted !~ '^[A-Za-z0-9_]{3,24}$'
     or exists (select 1 from public.profiles where username operator(extensions.=) wanted::extensions.citext) then
    wanted := 'user_' || substr(replace(new.id::text, '-', ''), 1, 16);
  end if;
  insert into public.profiles (id, username, display_name)
  values (new.id, wanted, left(coalesce(new.raw_user_meta_data->>'display_name', ''), 60));
  if char_length(v) between 1 and 20 then
    insert into public.consents (user_id, version) values (new.id, v);
  end if;
  return new;
end $$;
