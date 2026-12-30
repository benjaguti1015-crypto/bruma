-- PASO 3. Primero crea el usuario en Authentication → Users → Add user (marca "Auto Confirm User").
-- Después cambia el correo de abajo por el de ese usuario y ejecuta. Repite por cada persona.
insert into public.admins (user_id)
select id from auth.users where email = 'CAMBIAR@correo.cl'
on conflict do nothing;
