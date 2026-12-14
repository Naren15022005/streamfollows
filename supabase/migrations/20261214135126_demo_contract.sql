-- Contrato del demo web: apoyo directo en la vitrina y RPC de conveniencia

alter table public.posts add column support_count integer not null default 0;

create table public.post_supports (
  post_id uuid not null references public.posts(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index on public.post_supports (user_id);
alter table public.post_supports enable row level security;
create policy read_visible on public.post_supports for select
  using (exists (select 1 from public.posts p where p.id = post_id));
revoke all on public.post_supports from anon, authenticated;
grant select on public.post_supports to anon, authenticated;

create function private.count_post_supports() returns trigger
language plpgsql security definer set search_path = '' as
$$ begin
  if tg_op = 'INSERT' then
    update public.posts set support_count = support_count + 1 where id = new.post_id;
  else
    update public.posts set support_count = support_count - 1 where id = old.post_id;
  end if;
  return null;
end $$;
revoke execute on function private.count_post_supports() from public;
create trigger post_supports_count after insert or delete on public.post_supports
  for each row execute function private.count_post_supports();

-- El slug pasa a ser opcional y se genera a partir del nombre
drop function public.create_community(text, text, text, public.visibility);
create function public.create_community(p_name text, p_description text default '',
  p_slug text default null, p_visibility public.visibility default 'public') returns public.communities
language plpgsql security definer set search_path = '' as
$$ declare uid uuid := private.require_user(); c public.communities; v_slug text := p_slug;
begin
  if (select count(*) from public.communities where created_by = uid and created_at > now() - interval '24 hours') >= 3 then
    raise exception 'rate_limited';
  end if;
  if v_slug is null then
    v_slug := trim(both '-' from left(regexp_replace(
      translate(lower(p_name), 'áéíóúüñ', 'aeiouun'), '[^a-z0-9]+', '-', 'g'), 30));
    if char_length(v_slug) < 3 or exists (select 1 from public.communities where slug = v_slug) then
      v_slug := trim(both '-' from v_slug || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    end if;
  end if;
  insert into public.communities (slug, name, description, visibility, created_by)
  values (v_slug, p_name, coalesce(p_description, ''), p_visibility, uid) returning * into c;
  insert into public.memberships (community_id, user_id, role) values (c.id, uid, 'owner');
  select * into c from public.communities where id = c.id;
  return c;
end $$;

-- Devuelve true si el usuario queda como miembro
create function public.toggle_membership(p_community uuid) returns boolean
language plpgsql security definer set search_path = '' as
$$ begin
  perform private.require_user();
  if private.role_in(p_community) is null then
    perform public.join_community(p_community);
    return true;
  end if;
  perform public.leave_community(p_community);
  return false;
end $$;

create function public.publish_showcase(p_community uuid, p_title text, p_url text) returns public.posts
language plpgsql security definer set search_path = '' as
$$ begin
  if char_length(trim(p_title)) < 5 then raise exception 'title_too_short'; end if;
  return public.create_post(p_community, 'showcase', trim(p_title), '', p_url);
end $$;

-- Devuelve true si el apoyo queda marcado
create function public.toggle_support(p_post uuid) returns boolean
language plpgsql security definer set search_path = '' as
$$ declare uid uuid; p public.posts; removed integer;
begin
  select * into p from public.posts where id = p_post and removed_at is null and kind <> 'discussion';
  if p.id is null then raise exception 'not_found'; end if;
  uid := private.require_member(p.community_id);
  if p.author_id = uid then raise exception 'own_entry'; end if;
  delete from public.post_supports where post_id = p_post and user_id = uid;
  get diagnostics removed = row_count;
  if removed > 0 then return false; end if;
  insert into public.post_supports (post_id, user_id) values (p_post, uid) on conflict do nothing;
  return true;
end $$;

-- En la vitrina no se comenta lo propio y se exige un mínimo de 10 caracteres
create or replace function public.add_comment(p_post uuid, p_body text) returns public.comments
language plpgsql security definer set search_path = '' as
$$ declare uid uuid; p public.posts; r public.comments;
begin
  select * into p from public.posts where id = p_post and removed_at is null;
  if p.id is null then raise exception 'not_found'; end if;
  uid := private.require_member(p.community_id);
  if p.kind <> 'discussion' then
    if p.author_id = uid then raise exception 'own_entry'; end if;
    if char_length(trim(p_body)) < 10 then raise exception 'comment_too_short'; end if;
  end if;
  if (select count(*) from public.comments where author_id = uid and created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'rate_limited';
  end if;
  insert into public.comments (post_id, author_id, body) values (p_post, uid, trim(p_body)) returning * into r;
  return r;
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
