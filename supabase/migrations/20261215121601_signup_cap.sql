create function private.signup_guard() returns trigger language plpgsql security definer set search_path = '' as
$$ begin
  if (select count(*) from private.pending_accounts) >= 100 then raise exception 'signups_paused'; end if;
  if (select count(*) from auth.users where created_at > now() - interval '1 hour') >= 30 then raise exception 'signups_busy'; end if;
  return new;
end $$;
revoke execute on function private.signup_guard() from public, anon, authenticated;
create trigger signup_guard before insert on auth.users for each row execute function private.signup_guard();