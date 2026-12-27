-- 1. Authentication > Users: create your first user (confirmed email).
-- 2. Replace the email below with that user's email; do not include a password.
insert into public.staff(user_id,role,display_name)
select id,'admin','Administrator' from auth.users where lower(email)=lower('YOUR_ADMIN_EMAIL@example.com')
on conflict(user_id) do update set role='admin';
-- This must return exactly the intended administrator.
select s.user_id,u.email,s.role,s.display_name from public.staff s join auth.users u on u.id=s.user_id;
