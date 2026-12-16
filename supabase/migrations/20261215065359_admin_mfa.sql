create or replace function private.require_admin() returns uuid
language plpgsql stable security definer set search_path = '' as
$$ begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if exists (select 1 from auth.mfa_factors where user_id = auth.uid() and status = 'verified')
     and coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' then
    raise exception 'mfa_required';
  end if;
  return auth.uid();
end $$;
