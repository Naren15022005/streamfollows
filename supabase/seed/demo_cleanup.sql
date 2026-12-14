-- Borra los datos de ejemplo (incluida la cuenta demo). Destructivo: revisar antes de ejecutar.
-- Las comunidades fundadas por cuentas de ejemplo se eliminan con todo su contenido,
-- incluido lo que hayan publicado usuarios reales dentro de ellas.
delete from public.communities where created_by in
  (select id from auth.users where email like '%@demo.streamfollows.invalid');
delete from auth.users where email like '%@demo.streamfollows.invalid';
