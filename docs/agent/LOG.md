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
