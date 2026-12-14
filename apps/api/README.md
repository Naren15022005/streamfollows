# API Stream Follows (NestJS)

```
npm install
cp .env.example .env
npm run dev     # http://localhost:4000 · documentación en /docs
npm test
```

- Todas las rutas exigen `Authorization: Bearer <accessToken>` salvo las marcadas `@Public()`.
- Actúa con el token del usuario: no usa `service_role` y RLS sigue aplicando.
- Las reglas de negocio están en funciones de Postgres (ver `docs/agent/DECISIONS.md`, ADR-003 y 004).

## Autenticación
`POST /auth/register` · `login` · `magic-link` · `refresh` · `logout` · `password/forgot` · `PUT /auth/password` · `GET /auth/oauth/:provider` · `GET /auth/me`

OAuth requiere habilitar cada proveedor en el panel de Supabase.

## Pendiente
Despliegue, edición de comunidad, resolver reportes, notificaciones y chat.
