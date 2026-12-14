-- Edición de comunidad y resolución de reportes

create function public.update_community(p_community uuid, p_description text default null, p_rules text default null)
returns public.communities
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_member(p_community); c public.communities;
begin
  if not private.is_mod(p_community) then raise exception 'forbidden'; end if;
  update public.communities
     set description = coalesce(p_description, description), rules = coalesce(p_rules, rules)
   where id = p_community returning * into c;
  insert into public.mod_actions (community_id, actor_id, action, target_id)
  values (p_community, uid, 'update_community', p_community);
  return c;
end $$;

create function public.resolve_report(p_report uuid) returns void
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user(); c uuid;
begin
  select community_id into c from public.reports where id = p_report and resolved_at is null;
  if c is null then raise exception 'not_found'; end if;
  if not private.is_mod(c) then raise exception 'forbidden'; end if;
  update public.reports set resolved_at = now() where id = p_report;
  insert into public.mod_actions (community_id, actor_id, action, target_id)
  values (c, uid, 'resolve_report', p_report);
end $$;

revoke execute on function public.update_community(uuid, text, text), public.resolve_report(uuid) from public, anon;
grant execute on function public.update_community(uuid, text, text), public.resolve_report(uuid) to authenticated;
