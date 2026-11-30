-- Sign-in emails of the given accounts, so the admins can reach people. Admin only. Safe to rerun.

create or replace function admin_user_emails(ids uuid[]) returns table (id uuid, email text)
language plpgsql security definer set search_path = public stable as $$
begin
  if not is_admin() then raise exception 'admins only'; end if;
  return query select u.id, u.email::text from auth.users u where u.id = any(ids[1:100]);
end;
$$;

revoke all on function admin_user_emails(uuid[]) from public, anon;
grant execute on function admin_user_emails(uuid[]) to authenticated;
