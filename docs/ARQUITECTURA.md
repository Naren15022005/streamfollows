# Arquitectura

```
Web (Next.js + Tailwind)      App móvil (después)
            └────────┬────────┘
              API NestJS (monolito modular, REST)
                     │
     Supabase: PostgreSQL · Auth · Storage · Realtime
```

## Módulos de la API
identidad · comunidades · contenido · feed · rondas · chat · moderación · notificaciones · integraciones (un adaptador por plataforma)

## Criterios
- Las reglas de negocio viven en la API; los clientes no escriben directo en las tablas (RLS activo como defensa).
- Chat en tabla propia, separada de publicaciones.
- Redis solo cuando haga falta (colas, caché, límites).
- Sin microservicios ni Kubernetes al inicio.

## Fases
1. Base: registro, perfiles, comunidades, roles.
2. Contenido: publicaciones, comentarios, votos, feed, reportes, moderación.
3. Apoyo: cuentas vinculadas, vitrina, rondas, reputación.
4. Tiempo real: chat, notificaciones, avisos de directo.
5. Crecimiento: búsqueda, app móvil, monetización.

MVP: fases 1 a 3. Sin voz.

## Demo (temporal)
La web habla directo con Supabase; NestJS entra después (ADR-003). Contrato: [API](API.md).
