# LOG

## 2026-12-14 08:38 — bootstrap
- Qué: memoria del proyecto, producto y arquitectura en Markdown.
- Archivos: docs/, .gitignore
- Verificación: `git status --short` → solo docs/ y .gitignore
- Commit: el que introduce esta entrada

## 2026-12-14 — [web] frontend del demo
- Qué: landing, entrada demo, comunidades, vitrina con ronda de apoyo y perfil; datos mock en el navegador (apps/web/src/lib/store.ts).
- Archivos: apps/web/
- Verificación: `npm run build` y `npm run lint` limpios; 5 rutas responden 200; capturas revisadas.
- Commit: el que introduce esta entrada

## 2026-12-14 — [web] despliegue en Vercel
- Qué: proyecto `streamfollows`, directorio raíz apps/web, repo de GitHub conectado.
- Verificación: https://streamfollows.vercel.app responde 200 con la landing.
- Commit: el que introduce esta entrada

## 2026-12-14 — [api] base de datos del demo
- Qué: proyecto Supabase, esquema con RLS y RPC, contrato del demo.
- Archivos: supabase/, docs/
- Verificación: supabase/tests/rules.sql y demo.sql → TESTS_OK; advisors de seguridad: solo avisos esperados de RPC security definer.
- Commit: el que introduce esta entrada

## 2026-12-14 — [web] rediseño minimalista y nuevas rutas
- Qué: tema claro neutro con un acento; rutas /inicio, /como-funciona, /privacidad, /comunidades/nueva, /c/[slug]/{ronda,miembros,reglas,publicar}, /p/[id], /u/[handle], /ajustes y 404.
- Archivos: apps/web/
- Verificación: build y lint limpios; 13 flujos en Edge (playwright) sin errores de consola ni desborde a 390 px.
- Commit: el que introduce esta entrada

## 2026-12-14 — [api] API NestJS con autenticación
- Qué: auth, perfiles, comunidades, publicaciones, rondas y moderación; guard global, validación, límites y Swagger.
- Archivos: apps/api/
- Verificación: `npm test` → 6/6; recorrido real login → crear → comentar → refresh → logout, con datos borrados después.
- Commit: el que introduce esta entrada

## 2026-12-14 — [web] registro, login y datos en Supabase
- Qué: /registro y /entrar con correo y contraseña; store.ts lee con RLS y escribe por RPC; variables públicas en Vercel.
- Archivos: apps/web/
- Verificación: build y lint limpios; 13 flujos con dos cuentas temporales contra Supabase (borradas después).
- Pendiente: ajustes de Auth en el panel (confirmación de correo, Site URL); recuperar contraseña.
- Commit: el que introduce esta entrada

## 2026-12-14 — [web] portada nueva
- Qué: hero asimétrico con una ronda de ejemplo animada, sin tarjetas ni bordes; pasos en texto.
- Archivos: apps/web/src/app/(site)/, apps/web/src/app/globals.css
- Verificación: build y lint limpios; capturas a 1366 y 390 px sin desborde.
- Commit: el que introduce esta entrada

## 2026-12-14 — [api] despliegue
- Qué: API en Vercel (proyecto streamfollows-api). Pasa a ESM y límite de peticiones propio, porque Vercel no carga ESM desde CommonJS.
- Archivos: apps/api/, .gitignore
- Verificación: `npm test` → 7/7; producción: health 200, communities 200, auth/me 401, docs 200.
- Commit: el que introduce esta entrada

## 2026-12-14 — [api] edición, reportes y datos de demo
- Qué: RPC update_community y resolve_report (y sus endpoints); 4 comunidades, 12 showcases y cuenta demo de ejemplo.
- Archivos: supabase/, apps/api/, docs/API.md
- Verificación: prueba SQL → TESTS_OK; contadores coherentes; login demo 200.
- Commit: el que introduce esta entrada

## 2026-12-14 — [api] backend del panel de administración
- Qué: rol de administrador, funciones del panel, suspensión de cuentas y `/admin/*`.
- Archivos: supabase/, apps/api/, docs/
- Verificación: prueba SQL de permisos → TESTS_OK; `npm test`. Cuenta administradora creada después, con autorización del usuario.
- Commit: el que introduce esta entrada

## 2026-12-14 — [web] panel de administración
- Qué: /admin (resumen, usuarios, comunidades, reportes, actividad), 404 para no administradores; botón de reportar y cambio de contraseña.
- Archivos: apps/web/
- Verificación: build y lint limpios; panel probado con respuestas simuladas (escritorio y 390 px). Falta probarlo con la cuenta administradora real.
- Commit: el que introduce esta entrada

## 2026-12-14 — [api] endurecimiento tras auditoría
- Qué: permisos de is_admin, límites sin carreras, borrado de cuenta, marca is_demo, pruebas de seguridad.
- Archivos: supabase/, apps/api/, docs/
- Verificación: security.sql y prueba de humo → TESTS_OK; `npm test`.
- Commit: el que introduce esta entrada

## 2026-12-14 — [web] vista de red social
- Qué: tres columnas (navegación, muro, sugerencias), compositor, publicaciones con vista previa, portadas en comunidad y perfil, /publicar.
- Archivos: apps/web/
- Verificación: build y lint limpios; capturas con sesión simulada a 1366 y 390 px sin desborde.
- Commit: el que introduce esta entrada

## 2026-12-14 — [web] correcciones de la auditoría
- Qué: U1-U5, U7-U10, borrado de cuenta, esqueletos y reintento, validaciones, privacidad; Vitest y Playwright público.
- Archivos: apps/web/
- Verificación: 11 pruebas unitarias, build y lint limpios; Playwright contra producción. U6 queda a decisión del usuario.
- Commit: el que introduce esta entrada

## 2026-12-14 — [api] red social gamer
- Qué: seguidores, muro, perfil gamer, emparejamiento, búsqueda de grupo, chat y notificaciones.
- Archivos: supabase/, apps/api/, docs/
- Verificación: prueba SQL de reglas → TESTS_OK; `npm test`.
- Commit: el que introduce esta entrada

## 2026-12-14 — [web] red social gamer
- Qué: muro con pestañas, seguir, notificaciones, perfil gamer, /jugadores, /grupos, chat de comunidad y textos (U6).
- Archivos: apps/web/
- Verificación: build, lint y 11 pruebas; lecturas en producción. Escrituras sin probar con cuentas reales.
- Commit: el que introduce esta entrada

## 2026-12-16 — [web] recuperar contraseña
- Qué: enlace "¿Olvidaste tu contraseña?" en /entrar; /recuperar (pide correo, respuesta neutra) y /recuperar/nueva (sesión del enlace, nueva contraseña). Llama a Supabase con la clave pública, igual que el resto del web.
- Archivos: apps/web/ (entrar, recuperar, recuperar/nueva, lib/store.ts, lib/validation.ts y test)
- Verificación: npm test 16/16, lint y build limpios, tsc --noEmit limpio.
- Pendiente: prueba extremo a extremo sin SMTP; añadir https://<dominio>/recuperar/nueva a las URLs de redirección permitidas en Supabase (lo hace el usuario en el panel).
- Commit: 470e61e

## 2026-12-16 — registro: privacy_version y migraciones de consentimiento
- Qué: la web envía privacy_version "2026-12-14" en el alta (la base exige consent_required); aviso de privacidad en /registro. Backend versionó la migración enforce_open_and_consent (ya aplicada en remoto) y las pruebas SQL de fixtures.
- Archivos: apps/web/ (515b71a); supabase/migrations/20261214153722_enforce_open_and_consent.sql (75739ca); supabase/tests/ (62dff14).
- Verificación: funciones y triggers comparados con pg_get_functiondef en remoto; build/lint/test de web. Alta real en producción sin probar.
- Pendiente: prueba de alta con cuenta temporal (requiere confirmación del usuario); decidir sobre send_support anon; activar protección de contraseñas filtradas en Supabase.
- Commit: el que introduce esta entrada

## 2026-12-16 — publicación en main
- Qué: feat/arquitectura-base (32 commits) hecho fast-forward a main (85e35fc). Incluye recuperar contraseña, alta con privacy_version, send_support documentado, migraciones admin_mfa y enforce_open_and_consent versionadas, y deuda de migraciones en docs/DEUDA_MIGRACIONES.md.
- Verificación: revisión de secretos en el diff (solo .env.example con marcadores); push sin fuerza.
- Pendiente: alta de prueba en producción (frontend, autorizada); calibración de puntos (backend prepara, sin aplicar); ajustes del panel de Supabase (MFA admin, protección de contraseñas filtradas, URL de recuperación).
- Commit: el que introduce esta entrada

## 2026-12-16 — diagnóstico de pruebas públicas (frontend)
- Qué: la portada pasa en local con el código de main; el fallo en producción venía de un despliegue anterior. "Un visitante ve comunidades…" depende de datos: sin comunidades en Supabase no aparecen enlaces /c/. El spec no está desactualizado y no se cambió.
- Archivos: ninguno (solo diagnóstico).
- Verificación: servidor local en :3100, sin producción.
- Pendiente (usuario): mantener la comunidad demo en producción o borrarla antes de abrir (STATE.md).
- Commit: el que introduce esta entrada

## 2026-12-17 — verificación de administrador tras quitar el factor TOTP
- Qué: el factor TOTP del administrador ya no existe en auth.mfa_factors (borrado el 2026-12-17). La sesión del navegador conserva nivel aal2 con datos viejos, así que /admin muestra "No encontramos tu factor de verificación".
- Verificación (solo SELECT en remoto, con claims locales): admin sin factor verificado → private.require_admin() devuelve su uid; usuario no admin → 'forbidden'. Siguen existiendo 1 admin en private.admins.
- Pendiente (usuario): autorizar el arreglo en apps/web/src/components/admin/mfa.tsx (useMfaLevel) o, alternativamente, cerrar sesión y volver a entrar.
- Commit: el que introduce esta entrada

## 2026-12-17 — extracción de la deuda de migraciones (backend, en curso)
- Qué: migraciones remotas sin archivo, pasadas al repo en lotes con md5 y tamaño contra schema_migrations. Lotes 1–4 (13 de 22) en la rama local extraccion-deuda-lote1: 970618a, ec77454, f8da865, 4ae51b0. Sin push.
- Pendiente: 9 migraciones (lote 5); replay completo en base limpia (no posible en local); repaso del lote 1 contra remoto.
- Decisión: no se usa la CLI de Supabase con credenciales sin autorización explícita del usuario.
- Commit: el que introduce esta entrada
