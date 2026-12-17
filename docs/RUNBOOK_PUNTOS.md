# Runbook: aplicar el sistema de puntos en remoto

Proyecto Supabase `rzqdjcfoxuhxdqcpfmpf`. Ninguna de estas migraciones está aplicada en remoto. Aplicar cada paso solo con aprobación explícita de la persona responsable; este documento no autoriza nada por sí mismo.

## Prerrequisito de repo

**Estado: cumplido.** La PR #2 está fusionada en `feat/arquitectura-base` (4c39e9e). La comprobación por blob de abajo sale vacía contra `origin/feat/arquitectura-base` (verificado 2026-12-16).

Las tres migraciones reemplazan piezas que no están en `feat/arquitectura-base` sino en la PR #2 (`extraccion-deuda-lote1`): `private.award` original y el check `point_ledger_reason_check` con `support, round, follow, boost` (`20261214160052_points_rules.sql`); `private.on_support_points` y `private.on_mark_points` (`20261214152611_alerts_and_points.sql`, `20261214160052_points_rules.sql`); `public.boost_post` original (`20261214152611_alerts_and_points.sql`); `public.my_stats` original (`20261214193525_my_stats.sql`). Hasta que la PR #2 se fusione en `feat/arquitectura-base`, el repo no reproduce el estado previo a estas tres migraciones. Las tres migraciones de este runbook (20261216120000, 130000 y 140000) sí están ya en `feat/arquitectura-base`.

Comprobación de repo antes de aplicar (solo git, sin remoto). Cada archivo de la PR #2 debe existir en `feat/arquitectura-base` con el mismo contenido (mismo blob). Así vale aunque la fusión sea squash:

```sh
git fetch origin
for f in $(git ls-tree --name-only origin/extraccion-deuda-lote1 supabase/migrations/); do
  a=$(git rev-parse "origin/extraccion-deuda-lote1:$f")
  b=$(git rev-parse "origin/feat/arquitectura-base:$f" 2>/dev/null)
  [ "$a" = "$b" ] || echo "NO está en feat (o cambió): $f"
done
```

Debe salir sin líneas. Si sale alguna, la PR #2 no está fusionada y no se aplica nada. Hoy salen las 22 líneas de la deuda, porque la PR sigue abierta.

Nombres que no existen todavía y que las comprobaciones deben ver como ausentes: `public.open_post`, `private.expire_points`, y el trigger `publish_points` (es un trigger, no una función).

## Orden de aplicación

Las tres van en este orden exacto. No se pueden saltar ni invertir.

1. `20261216120000_points_calibration.sql`: milésimas (1 punto = 1000), topes diarios, apertura y publicación con puntos. Añade `open`, `publish` al check de `point_ledger.reason`.
2. `20261216130000_points_expiry.sql`: caducidad FIFO a 90 días, función `private.expire_points`. Añade `expire` al check. Necesita el paso 1.
3. `20261216140000_my_stats_expired.sql`: `my_stats` separa `spent` (solo boost) y añade `expired`. Lee el motivo `expire`, así que necesita el paso 2.

Cada migración se aplica en una sola transacción con su versión de `supabase_migrations`.

## Comprobaciones previas (solo SELECT)

Ejecutar antes del paso 1. Si algo no cuadra, parar.

```sql
-- 1. Última versión aplicada: debe ser 20261215121601
select max(version) from supabase_migrations.schema_migrations;

-- 2. Check actual: solo support, round, follow, boost
select pg_get_constraintdef(oid) from pg_constraint where conname = 'point_ledger_reason_check';

-- 3. Ningún motivo nuevo en el libro todavía: debe dar 0
select count(*) from public.point_ledger where reason in ('open', 'publish', 'expire');

-- 4. Sin trigger ni función de puntos nuevos: debe dar 0 filas
select tgname from pg_trigger where tgname = 'publish_points';
select proname from pg_proc where proname in ('open_post', 'expire_points') and pronamespace in ('public'::regnamespace, 'private'::regnamespace);

-- 5. Copia de seguridad de las definiciones que se van a reemplazar (guardar la salida)
select pg_get_functiondef('private.award(uuid,uuid,text,uuid,uuid)'::regprocedure);
select pg_get_functiondef('public.boost_post(uuid)'::regprocedure);
select pg_get_functiondef('public.my_stats(integer,text)'::regprocedure);
select pg_get_functiondef('private.on_support_points()'::regprocedure);
select pg_get_functiondef('private.on_mark_points()'::regprocedure);

-- 6. Pg_cron: no debe existir ningún job de puntos
select jobname, schedule, command from cron.job;

-- 7. Recuento base para comparar después
select reason, count(*), sum(amount) from public.point_ledger group by reason order by reason;
```

## Pruebas antes de aplicar (dentro de transacción que se revierte)

Los tests `supabase/tests/points.sql`, `expiry.sql` y `my_stats_points.sql` terminan en `raise exception 'TESTS_OK'` dentro de un `begin ... rollback`. Ejecutarlos en remoto no deja cambios. Confirmar que devuelven `TESTS_OK` antes de aplicar.

## Pasos de aplicación

1. Aplicar `20261216120000_points_calibration.sql`. Comprobar: el check incluye `open` y `publish`; `boost_post` descuenta 50000.
2. Aplicar `20261216130000_points_expiry.sql`. Comprobar: el check incluye `expire`; `private.expire_points` no es ejecutable por `anon` ni `authenticated`.
3. Aplicar `20261216140000_my_stats_expired.sql`. Comprobar: `my_stats()` devuelve la clave `expired` dentro de `points`.

## Comprobaciones posteriores

```sql
-- A. El libro no ha cambiado de signo ni de suma respecto al paso 7 previo
select reason, count(*), sum(amount) from public.point_ledger group by reason order by reason;

-- B. Ningún saldo negativo
select user_id, sum(amount) as balance from public.point_ledger group by user_id having sum(amount) < 0;

-- C. Permisos de la función de caducidad
select has_function_privilege('authenticated', 'private.expire_points(uuid)', 'execute');  -- debe ser false
select has_function_privilege('anon', 'private.expire_points(uuid)', 'execute');           -- debe ser false

-- D. Los tests se vuelven a ejecutar sobre remoto y deben dar TESTS_OK
-- E. Advisors de seguridad: sin hallazgos nuevos respecto a la línea base
```

## Plan de reversión

Las migraciones no tienen archivo de reversión. Si hay que deshacer:

1. Restaurar las definiciones guardadas en la comprobación previa 5 (`create or replace` con el texto guardado).
2. Quitar las filas de los motivos nuevos. Esto cambia saldos: requiere decisión explícita antes de ejecutarlo.
   ```sql
   delete from public.point_ledger where reason in ('open', 'publish', 'expire');
   ```
3. Restaurar el check original `reason in ('support','round','follow','boost')`. Solo funciona después del paso 2.
4. Quitar la versión de `supabase_migrations.schema_migrations` solo si el equipo lo decide.

Si se reconstruye el libro desde el histórico, no borrar nada sin antes guardar una copia.

## Job de pg_cron (paso aparte, no forma parte de la aplicación)

No se programa con las migraciones. Se propone aparte, después de validar los pasos 1 a 3:

```sql
select cron.schedule('expire_points_daily', '0 3 * * *', $$select private.expire_points()$$);
```

Para retirarlo: `select cron.unschedule('expire_points_daily');`
