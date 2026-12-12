create or replace function public._new_invite_code() returns text
language plpgsql volatile set search_path = public as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
begin
  loop
    code := '';
    for i in 1..8 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from groups where invite_code = code);
  end loop;
  return code;
end $$;

create or replace function public.create_group(p_name text) returns public.groups
language plpgsql security definer set search_path = public as $$
declare g groups;
begin
  if auth.uid() is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  insert into groups (name, invite_code, created_by)
    values (btrim(p_name), _new_invite_code(), auth.uid()) returning * into g;
  insert into group_members (group_id, user_id, role) values (g.id, auth.uid(), 'admin');
  return g;
end $$;

create or replace function public.join_group_by_code(p_code text) returns public.groups
language plpgsql security definer set search_path = public as $$
declare g groups;
begin
  if auth.uid() is null then raise exception 'not_authenticated' using errcode = '42501'; end if;
  select * into g from groups where invite_code = upper(btrim(p_code));
  if not found then raise exception 'invalid_invite'; end if;
  insert into group_members (group_id, user_id) values (g.id, auth.uid()) on conflict do nothing;
  return g;
end $$;

create or replace function public.set_member_role(p_group uuid, p_user uuid, p_role public.group_role) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_group_admin(p_group) then raise exception 'forbidden' using errcode = '42501'; end if;
  update group_members set role = p_role where group_id = p_group and user_id = p_user;
end $$;

revoke execute on function public._new_invite_code() from public, anon, authenticated;
