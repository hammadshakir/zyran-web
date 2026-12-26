-- Makes zyranfragnance@gmail.com the only admin.
-- 1) First sign up on the site with zyranfragnance@gmail.com and confirm the email.
-- 2) Then run this whole file in Supabase -> SQL Editor. Safe to run again.

create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case when lower(new.email) = 'zyranfragnance@gmail.com' then 'admin' else 'customer' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

insert into public.profiles (id, email, role)
select id, email, 'admin' from auth.users where lower(email) = 'zyranfragnance@gmail.com'
on conflict (id) do update set role = 'admin';

-- Only zyranfragnance@gmail.com stays admin; any older admin becomes a customer.
-- (Skipped until that account exists, so the store is never left without an admin.)
update public.profiles set role = 'customer'
 where role = 'admin' and lower(email) <> 'zyranfragnance@gmail.com'
   and exists (select 1 from public.profiles where role = 'admin' and lower(email) = 'zyranfragnance@gmail.com');

-- Result: should show exactly one row, zyranfragnance@gmail.com
select email, role from public.profiles where role = 'admin';
