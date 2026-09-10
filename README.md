# 🚀 Streamfollows — Plataforma de Apoyo Mutuo para Creadores de Contenido

**Streamfollows** es una plataforma web full-stack diseñada para fomentar el crecimiento orgánico y la colaboración entre creadores de contenido (streamers, editores, desarrolladores, VTubers). Los creadores publican misiones, campañas y solicitudes de colaboración; la comunidad los apoya a cambio de **Karma**, reputación e índice de confianza (*Trust Index*).

---

## 🏗️ Arquitectura y Stack Tecnológico

| Capa | Tecnología | Versión | Descripción |
| :--- | :--- | :--- | :--- |
| **Backend** | NestJS | `^11.0.1` | Framework Node.js/Express con TypeScript y arquitectura modular. |
| **Frontend** | Angular | `^22.1.0` | Angular Standalone Components (sin `@NgModule`), reactivo con RxJS (`BehaviorSubject`). |
| **Persistencia** | Firestore / In-Memory | `^14.2.0` | **Híbrido:** `DatabaseStore` en memoria con fallback automático + Firebase Firestore Admin SDK. |
| **Estilos** | CSS Vanilla | Standard | Tema Gamer Dark Mode con efecto *Glassmorphism*, FontAwesome 6.4 y Google Fonts (*Inter* / *Outfit*). |
| **Testing** | Jest / Vitest | Latest | Backend unit & E2E con Jest/Supertest. Frontend con Vitest (jsdom). |

---

## 📊 Estado Actual del Proyecto: Lo Realizado

### 🟢 Backend (NestJS API REST)

- **Módulo de Autenticación (`/auth`)**:
  - `POST /api/auth/register`: Registro de creadores con asignación de +100 Karma de bienvenida y generación de token de sesión.
  - `POST /api/auth/login`: Autenticación por usuario o email con generación de token.
- **Módulo de Usuarios y Matchmaking (`/users`)**:
  - `GET /api/users`: Lista general de creadores.
  - `GET /api/users/leaderboard`: Clasificación por *reputationScore* y *karma*.
  - `GET /api/users/matchmaking/:userId`: Algoritmo de afinidad por categorías, país, idioma y plataformas compartidas (65% – 98% compatibilidad).
  - `GET /api/users/:id` & `GET /api/users/username/:username`: Consulta de perfiles.
  - `PATCH /api/users/:id`: Edición de datos del perfil.
  - `POST /api/users/:id/social-link`: Gestión de redes sociales vinculadas.
- **Módulo de Feed, Publicaciones y Misiones (`/posts`)**:
  - `GET /api/posts`: Feed global con filtrado por `platform`, `postType` y `campaignType`.
  - `POST /api/posts`: Publicación de post o misión. Las misiones verifican costo de Karma (`karma >= reward * 5`) y lo descuentan del autor.
  - `PATCH /api/posts/:id/like`: Conmutación optimista de likes.
  - `PATCH /api/posts/:id/poll`: Votación en tiempo real en encuestas dentro de publicaciones.
  - `GET /api/posts/:id/comments` & `POST /api/posts/:id/comments`: Comentarios con soporte para texto, GIFs, Stickers y Emojis.
  - `POST /api/posts/:id/claim`: Reclamo de apoyo. Suma Karma al apoyador e incrementa métricas de la campaña.
- **Módulo de Colaboraciones (`/collaborations`)**:
  - `GET /api/collaborations`: Lista de propuestas de colaboración filtrables por rol o estado.
  - `POST /api/collaborations`: Creación de convocatorias de colaboración.
  - `POST /api/collaborations/:id/apply`: Postulación a colaboradores.
- **Módulo de Eventos de Creadores (`/events`)**:
  - `GET /api/events`: Calendario de streamings especiales, podcasts y eventos comunitarios.
- **Módulo de Stickers y Giphy (`/stickers` & `/giphy`)**:
  - `GET /api/stickers` & `GET /api/stickers/mine`: Colección global y biblioteca personal de stickers del creador.
  - `POST /api/stickers` & `DELETE /api/stickers/:id`: Subida y eliminación de stickers personalizados.
  - `GET /api/giphy/search`: Proxy hacia Giphy para búsqueda de GIFs en comentarios.
- **Módulo Firebase Firestore (`/firebase`)**:
  - Inicialización limpia condicional (si no existen credenciales `.env`, opera 100% en memoria de forma autónoma).
  - `FirebaseMigrationService`: Migración y sembrado automático de semillas en Firestore al iniciar.

---

### 🟢 Frontend (Angular 22 Standalone)

- **Diseño Responsive & UI Glassmorphism**:
  - Tema dark profesional optimizado para creadores.
  - Notificaciones *Toast* animadas para acciones clave (login, claim de karma, postulaciones, likes).
- **Componentes Creados e Integrados**:
  - `Header`: Barra superior con logo, selector de plataforma y contador de Karma/notificaciones.
  - `LandingHero`: Vista de bienvenida para visitantes con llamadas a la acción (*Call to Action*).
  - `SidebarNav`: Perfil rápido del usuario logueado y navegación principal.
  - `SidebarDiscovery`: Tarjetas de Matchmaking por afinidad, Leaderboard de creadores top y Comunidades trending.
  - `AuthModal`: Modal para inicio de sesión y registro de nuevos creadores.
  - `CampaignModal`: Formulario para crear misiones/campañas con slider de recompensa de Karma.
  - `CreatorDashboard`: Panel de métricas del creador (seguidores, vistas promedio, viewers en vivo, nivel y logros).
- **Integración con Servicios (`StreamfollowsService`)**:
  - Conexión HTTP activa contra la API NestJS (`http://localhost:3000/api`).
  - Popovers interactivos de selección de GIFs (vía Giphy backend) y Stickers de creador para comentarios.
  - Sistema de encuestas interactivas (*Polls*) en las tarjetas del feed.

---

## ⏳ Roadmap de Implementación a Producción (Firebase-first)

La secuencia detallada de desarrollo se encuentra estructurada en el documento [**`ROADMAP.md`**](file:///c:/Users/alfon/OneDrive/Documentos/Proyectos/Streamfollows/ROADMAP.md) dividido en **10 Fases Ejecutables** con criterios de hecho (*Definition of Done*):

- [x] **Fase 0 — Preparación de Firebase:** Setup en Firebase Console (Firestore, Auth, Storage), variables en `.env` y reglas `firestore.rules`.
- [x] **Fase 1 — Firestore como Fuente Única de Verdad (SSOT):** `FirestoreRepository<T>` genérico en NestJS backend y eliminación del fallback volátil a memoria.
- [x] **Fase 2 — Autenticación Real con Firebase Auth:** `FirebaseAuthGuard` en NestJS Admin SDK, sync de perfil `users/{uid}` y `@angular/fire/auth` + `AuthInterceptor` en frontend.
- [x] **Fase 3 — DTOs y Validación (Class-Validator):** Clases DTO por módulo y `ValidationPipe` global en NestJS.
- [x] **Fase 4 — Workflow Real de Verification de Claims:** Claims en estado `PENDING`, aprobación del creador con `runTransaction` y `ClaimVerificationPanel`.
- [x] **Fase 5 — Enrutamiento Frontend (Angular Router):** Rutas SPA (`/feed`, `/dashboard`, `/collaborations`, `/events`), `AuthGuard` y `<router-outlet>`.
- [x] **Fase 6 — Media Storage (Firebase Storage):** Endpoint `POST /media/upload`, reglas de almacenamiento y `FileUploaderComponent`.
- [x] **Fase 7 — Tiempo Real (Firestore Listeners):** Suscripciones reactivas en frontend con `onSnapshot` / `collectionData` para Karma, likes y comentarios en vivo.
- [x] **Fase 8 — Entornos, CORS & Error Handling:** Configuración de `FRONTEND_URL`, `HttpExceptionFilter` global e independización de `.env`.
- [x] **Fase 9 — Despliegue en Producción:** Firebase Hosting para frontend Angular, Google Cloud Run para backend NestJS y rewrites en `firebase.json`.

Consulta la guía paso a paso en [**`ROADMAP.md`**](file:///c:/Users/alfon/OneDrive/Documentos/Proyectos/Streamfollows/ROADMAP.md).

---

## 🚀 Guía de Instalación y Ejecución Local

### Prerrequisitos
- **Node.js**: v18.0.0 o superior.
- **npm**: v9.0.0 o superior.

---

### 1. Configuración del Backend

```bash
# Navegar al directorio del backend
cd backend

# Instalar dependencias
npm install

# (Opcional) Configurar variables de entorno para Firebase
cp .env.example .env
# Completa tus credenciales de Firebase en .env si deseas usar Firestore real.
# Si no las configuras, el backend funcionará en memoria automáticamente.

# Iniciar servidor en modo desarrollo
npm run start:dev
```
El servidor backend se ejecutará en: **`http://localhost:3000/api`**

---

### 2. Configuración del Frontend

```bash
# En una nueva terminal, navegar al directorio del frontend
cd frontend

# Instalar dependencias
npm install

# Iniciar servidor de desarrollo de Angular
npm start
```
La aplicación web se abrirá automáticamente en: **`http://localhost:4200`**

---

## 📁 Estructura del Repositorio

```
Streamfollows/
├── backend/                        # Servidor NestJS (API REST)
│   ├── src/
│   │   ├── common/                 # Enums e Interfaces compartidas
│   │   ├── store/                  # DatabaseStore en memoria
│   │   └── modules/
│   │       ├── auth/               # Registro y Login
│   │       ├── users/              # Usuarios, Leaderboard y Matchmaking
│   │       ├── posts/              # Feed, Misiones, Likes, Comentarios y Claims
│   │       ├── collaborations/     # Gestión de Colaboraciones
│   │       ├── events/             # Calendario de Eventos
│   │       ├── stickers/           # Stickers de Creador
│   │       ├── giphy/              # Integración de GIFs con Giphy API
│   │       ├── communities/        # Comunidades de Creadores
│   │       └── firebase/           # Admin SDK e Inicializador Firestore
│   ├── package.json
│   └── tsconfig.json
├── frontend/                       # Aplicación Angular Standalone
│   ├── src/
│   │   ├── index.html
│   │   ├── styles.css              # Variables de tema gamer y estilos globales
│   │   └── app/
│   │       ├── components/         # Header, Landing, Sidebars, Modales, Dashboard
│   │       ├── models/             # Modelos de datos en TypeScript
│   │       ├── services/           # StreamfollowsService (HTTP & RxJS)
│   │       ├── app.ts              # Orquestador principal de la app
│   │       └── app.routes.ts       # Definición de rutas Angular
│   ├── package.json
│   └── angular.json
├── flujo.md                        # Documentación técnica extendida y análisis del sistema
└── README.md                       # Documento principal del proyecto
```

---

## 🧪 Testing y Calidad de Código

### Backend (NestJS)
```bash
cd backend
npm run test          # Ejecutar unit tests con Jest
npm run test:e2e      # Ejecutar tests end-to-end
```

### Frontend (Angular)
```bash
cd frontend
npm run test          # Ejecutar unit tests con Vitest
```

---

*Streamfollows — Desarrollado para conectar, impulsar y fortalecer la comunidad global de creadores de contenido.*
