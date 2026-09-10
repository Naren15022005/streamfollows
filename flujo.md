# Streamfollows — Contexto del Proyecto

Plataforma web de apoyo mutuo para creadores de contenido (streamers, editores,
devs, VTubers): los creadores lanzan **campañas/objetivos** (buscar seguidores,
espectadores, colaboradores, feedback, comunidad), otros usuarios los **apoyan**
y ganan **Karma** + reputación. Incluye matchmaking por afinidad, leaderboard,
comunidades, calendario de directos y dashboard del creador.

---

## 1. Stack y arquitectura

| Capa | Tecnología | Versión (del proyecto) |
|------|-----------|------------------------|
| Backend | NestJS (Node/Express, TypeScript) | `@nestjs/core ^11.0.1` |
| Frontend | Angular standalone, componentes puros | `@angular/core ^22.1.0` |
| Persistencia | **En memoria** (`DatabaseStore`) + **Firebase Firestore** opcional (Admin SDK `^14.2.0`) |
| Auth | JWT simulado a mano (`sf_jwt_<userId>_<ts>`) — no usa Guards de passport en la práctica | `@nestjs/jwt`, `passport-jwt` instalados pero sin uso real |
| Realtime | WebSocket/socket.io (`@nestjs/platform-socket.io`) **instalado pero sin gateway implementado** |
| Estilos | CSS plano con "glass panels", FontAwesome 6.4, Google Fonts (Inter/Outfit) |
| Tests | Backend: Jest + Supertest. Frontend: Vitest (jsdom) |

- Frontend dev server: `ng serve` (puerto por defecto de Angular).
- Backend: `npm run start:dev` → `http://localhost:3000/api`.
- CORS habilitado con `origin: '*'` + `credentials: true` en `main.ts`.
- Frontend hardcodea la API en `http://localhost:3000/api` (`streamfollows.service.ts:22`).

## 2. Estructura de carpetas

```
backend/
  src/
    main.ts                      # Bootstrap: CORS, prefijo global "api", puerto 3000
    app.module.ts                # Importa Firebase, Users, Posts, Auth, Communities
    app.controller.ts            # GET / (hello world)
    common/
      enums.ts                   # PlatformEnum, PostTypeEnum, CampaignTypeEnum,
                                 # ActionTypeEnum, RoleNeededEnum, CreatorLevelEnum,
                                 # ClaimStatusEnum, KarmaReasonEnum
      interfaces.ts              # UserProfile, Post, Comment, Campaign, Collaboration,
                                 # CreatorEvent, SupportClaim, KarmaTransaction, etc.
    store/
      database.store.ts          # Seed en memoria (3 users, 3 posts, 2 collabs, 2 eventos)
    modules/
      firebase/                  # Servicio global FirebaseAdmin + migración automática
      auth/                      # register / login
      users/                     # CRUD, leaderboard, matchmaking
      posts/                     # Feed, likes, comentarios, claims (Karma)
      communities/               # Comunidades hardcodeadas en el servicio
frontend/
  src/
    main.ts                      # bootstrapApplication standalone
    index.html                   # Título + FontAwesome + Google Fonts
    styles.css                   # Variables y estilos globales (tema gamer/dark)
    app/
      app.ts / app.html / app.css     # AppComponent "todo-en-uno": estado + orquestación
      app.routes.ts                    # Rutas VACÍAS (no usa router, todo es estado interno)
      app.config.ts                    # provideRouter + provideHttpClient
      models/streamfollows.models.ts   # Enums + interfaces duplicadas del backend
      services/streamfollows.service.ts# HTTP + BehaviorSubject + mocks de fallback
      components/
        header/                  # Navbar + filtro de plataformas
        landing-hero/            # Landing para visitantes
        sidebar-nav/             # Perfil del creador + nichos + sub-comunidades
        sidebar-discovery/       # Matchmaking + leaderboard + comunidades trending
        campaign-modal/          # Modal crear campaña
        auth-modal/              # Modal login/registro (solo UI)
        creator-dashboard/       # Métricas + logros del creador
```

## 3. Flujo de datos backend

### Capa de datos (patrón "fallback a memoria")

1. `FirebaseService` intenta inicializar Firestore con credenciales del `.env`
   (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`)
   o `GOOGLE_APPLICATION_CREDENTIALS`.
2. Si no hay credenciales → `getFirestore()` devuelve `null` y todo opera sobre
   `DatabaseStore` (arrays en memoria con seed).
3. `FirebaseMigrationService` (al arrancar): si Firestore está configurado y las
   colecciones están vacías, siembra `users`, `posts`, `collaborations`, `events`
   desde el seed en memoria.
4. Los servicios (Users, Posts) siguen el patrón: **intentar Firestore → si
   falla o está vacío → usar memoria**.

### Endpoints (prefijo global `/api`)

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/auth/register` | Crea usuario (+100 karma bono bienvenida) y devuelve token falso |
| POST | `/auth/login` | Busca por username/email, devuelve usuario + token falso |
| GET | `/users` | Todos los usuarios |
| GET | `/users/leaderboard` | Ordenados por `reputationScore`/`karma` |
| GET | `/users/matchmaking/:userId` | Recomendaciones por afinidad (categorías, idioma, país, plataformas) |
| GET | `/users/:id` · `/users/username/:username` | Búsqueda por id / handle |
| PATCH | `/users/:id` | Actualizar perfil |
| POST | `/users/:id/social-link` | Añadir/reemplazar link social |
| GET | `/posts?platform=&postType=` | Feed con filtros |
| GET | `/posts/:id` | Post individual |
| POST | `/posts` | Crear post (campaña/misión; misión descuenta karma*5 del autor) |
| PATCH | `/posts/:id/like` | Toggle like (body `{userId}`) |
| GET/POST | `/posts/:id/comments` | Listar / añadir comentario |
| POST | `/posts/:id/claim` | Reclamar apoyo (suma karma al reclamante) |
| GET | `/posts/:id/claims` | Claims de un post |
| PATCH | `/posts/claims/:claimId/verify` | Verificar/rechazar claim |
| GET | `/communities` · `/communities/:slug` | Comunidades hardcodeadas |
| POST | `/communities/:slug/join` | Suma miembro (solo memoria) |

### Reglas de negocio clave (posts.service.ts)

- **Crear misión/campaña**: si `postType === MISSION`, el autor necesita
  `karma >= karmaReward * 5`; se descuenta ese costo y se registra transacción.
- **Claim (apoyar objetivo)**: no puedes reclamar tu propio post, no puedes
  reclamar dos veces el mismo post; el claim se crea con `status: VERIFIED`
  (auto-aprobado) y suma `karmaReward` al reclamante. El flujo de verificación
  manual (`verifyClaim`) solo aplica si el estado es `PENDING`, que hoy nunca
  ocurre porque todo nace VERIFIED.
- **Karma**: sistema de doble vía (reward para quien apoya, cost para quien
  publica misión) con historial en `karmaTransactions`.

## 4. Flujo de datos frontend

### Servicio (`streamfollows.service.ts`)

- `currentUserSubject: BehaviorSubject<UserProfile>` — arranca **hardcodeado**
  como `AlexStreamer` (usr-1) aunque el usuario no haya iniciado sesión.
- Cada llamada HTTP tiene `catchError(() => of(mock...))`: si el backend no
  responde, la app cae en datos mock locales (mismos seeds).
- **No hay auth real**: `isLoggedIn` es solo una bandera booleana en memoria;
  el modal de login/registro (`AuthModalComponent`) ni siquiera llama al
  backend — solo emite un evento y la app marca al usuario como logueado.
- `getCollaborations()` y `getEvents()` **no llaman al backend**; devuelven
  mocks estáticos siempre.

### Estado de la app (`app.ts`)

Todo vive en `AppComponent` (orquestador único, sin router):

- `currentPage: 'HOME' | 'COMMUNITY'` — landing para visitantes vs comunidad.
- `activeTab: FEED | CAMPAIGNS | COLLABORATIONS | EVENTS | DASHBOARD`.
- `selectedPlatform`, `selectedCampaignType` — filtros del feed.
- Modales: `showAuthModal`, `showCreateModal`; toasts con `showToast()`.

### Flujos de usuario

1. **Visitante** → ve landing (`landing-hero`). Botones: "Registrarse Gratis" y
   "Explorar Comunidad" (va a COMMUNITY en modo lectura con banner de registro).
2. **Registro/Login** → `auth-modal` (UI pura, campos username/displayName/email/
   password/plataforma/nicho) → emite `authenticate` → app marca `isLoggedIn`,
   actualiza el nombre y muestra toast de bienvenida. **No persiste nada**.
3. **Explorar feed** → filtros por plataforma (header) y por tipo de campaña
   (barra rápida) → `loadPosts()` llama al backend con query params.
4. **Interactuar (like/comentar/crear/claim)** → si `!isLoggedIn` se abre el
   modal de registro (patrón gate). Acciones:
   - Like: toggle optimista local + `PATCH /posts/:id/like`.
   - Comentar: carga comentarios bajo el post y `POST /posts/:id/comments`.
   - Apoyar objetivo: abre `targetLink` en pestaña nueva + `POST /posts/:id/claim`
     → toast "+Karma y +15 de Reputación".
   - Crear campaña: `campaign-modal` (tipo, plataforma, título, categoría, link,
     descripción, slider de karma 10–50) → `POST /posts` → se inserta al inicio
     del feed local.
5. **Dashboard** → gate de login; muestra métricas (seguidores, vistas, viewers,
   reputación) y logros del `currentUser`.
6. **Sidebar derecha** → matchmaking por afinidad (%, botón "Conectar" solo hace
   toast) + top colaboradores (leaderboard) + comunidades trending hardcodeadas.

## 5. Modelos de dominio (idénticos en ambos lados)

- `UserProfile`: karma, trustIndex, reputationScore, tier (5 niveles), metrics
  (followers, avgViews, avgLiveViewers...), socialLinks verificados, achievements.
- `Post`: tipos SOCIAL / MISSION / CAMPAIGN / COLLABORATION; campos de campaña
  opcionales (campaignType, requestedActions, roleNeeded, targetLink).
- `SupportClaim`: PENDING / VERIFIED / REJECTED (hoy siempre VERIFIED).
- `Collaboration`, `CreatorEvent`, `Comment`, `KarmaTransaction`.
- `CampaignTypeEnum`: BUSCO_SEGUIDORES, BUSCO_ESPECTADORES, BUSCO_COLABORADORES,
  BUSCO_COMUNIDAD, BUSCO_OPINIONES.

## 6. Deuda técnica / inconsistencias detectadas

1. **Auth no existe**: tokens `sf_jwt_*` son strings falsos, no se validan en
   ninguna ruta; Guards de passport/jwt instalados pero sin usar; el modal de
   login no llama al backend; `bcrypt` instalado pero sin uso (no hay contraseñas).
2. **Contradicción de estado**: el frontend siempre arranca logueado como
   `AlexStreamer` (BehaviorSubject hardcodeado) pero muestra `isLoggedIn=false`,
   así que las acciones usan la identidad de Alex sin login real.
3. **Duplicación de mocks**: los seeds del backend (`database.store.ts`) y los
   mocks del frontend (`streamfollows.service.ts`) son copias casi idénticas;
   los modelos (`models/*.ts`) duplican el backend sin generación compartida.
4. **Rutas vacías**: `app.routes.ts` no tiene rutas; la navegación es estado
   booleano en `AppComponent` (sin deep-linking, sin historial).
5. **Claims auto-verificados**: `claimSupport` crea `status: VERIFIED` e incluso
   actualiza karma en Firestore, haciendo redundante (e inefectivo) el endpoint
   `verifyClaim`. Además, el karma se suma localmente en frontend *y* en backend
   (doble conteo al reclamar con backend activo).
6. **Inconsistencia de filtros**: el frontend envía `campaignType` como filtro
   pero el backend solo soporta `platform` y `postType` (el parámetro se ignora
   silenciosamente en `GET /posts`).
7. **Colaboraciones y eventos no están en backend**: el frontend consume mocks
   locales; el backend solo expone comunidades y posts.
8. **CORS `origin: '*'` con `credentials: true`** es inválido por spec (con
   wildcard y credenciales no funciona); además, sin cookies/tokens reales el
   CORS es un riesgo potencial.
9. **Firestore como "caché" frágil**: si Firestore tiene datos parciales, las
   lecturas mezclan fuentes (ej. `findAll` devuelve Firestore completo o nada).
   La migración solo siembra si las colecciones están 100% vacías.
10. **WebSockets instalados sin implementar** (`@nestjs/platform-socket.io`,
    `@nestjs/websockets`) — sin gateways ni eventos realtime.
11. **Sin validación de DTOs**: los controllers tipan bodies inline pero no usan
    `class-validator`/`ValidationPipe` a pesar de tener las dependencias.
12. **Fechas**: backend envía `Date` reales (Firestore requiere timestamps;
    `JSON.parse(JSON.stringify(...))` en migraciones convierte `Date` a string,
    posible problema de tipos al leer de Firestore).

## 7. Cómo correr el proyecto

```bash
# Backend (puerto 3000)
cd backend && npm install && npm run start:dev

# Frontend (dev server Angular)
cd frontend && npm install && npm start
```

Para activar Firestore: copiar `.env.example` → `.env` con credenciales del
service account de Firebase. Sin ellas, todo funciona 100% en memoria.
