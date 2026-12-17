-- Retira lo que quedó de WhatsApp (ADR-014). La tabla private.contacts se conserva: tiene datos.
create or replace function private.on_new_account() returns trigger language plpgsql security definer set search_path = '' as
$$ begin
  insert into private.pending_accounts (user_id) values (new.id);
  return null;
end $$;

drop function public.my_whatsapp();
drop function public.add_whatsapp(text);
drop function private.normalize_phone(text);

drop function public.admin_contact(text);
create function public.admin_contact(p_login text)
returns table (id uuid, username text, display_name text, email text)
language plpgsql stable security definer set search_path = '' as
$$ #variable_conflict use_column
begin
  perform private.require_admin();
  return query
  select pr.id, pr.username::text, pr.display_name, u.email::text
  from public.profiles pr join auth.users u on u.id = pr.id
  where lower(pr.username::text) = lower(trim(p_login)) or lower(u.email) = lower(trim(p_login));
end $$;

drop function public.admin_pending(int, int);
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

revoke all on function public.admin_contact(text), public.admin_pending(int, int) from public, anon;
grant execute on function public.admin_contact(text), public.admin_pending(int, int) to authenticated;