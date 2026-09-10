# 🗺️ Streamfollows — Guía de Implementación hacia Producción (Firebase-first)

Esta guía convierte el roadmap técnico en una secuencia ordenada y ejecutable, asumiendo que **Firebase** es la base de persistencia, autenticación y almacenamiento (*Storage*) definitiva para la plataforma.

---

## 📌 Convención de Trabajo
Cada fase cuenta con **Objetivo**, **Prerrequisitos**, **Pasos** y un **Criterio de "hecho" (*Definition of Done*)**. No se avanza de fase hasta no cumplir completamente el criterio de hecho correspondiente.

```mermaid
flowchart TD
    F0[Fase 0: Prep Firebase & .env] --> F1[Fase 1: Firestore como SSOT]
    F1 --> F2[Fase 2: Auth con Firebase Auth]
    F2 --> F3[Fase 3: DTOs & ValidationPipe]
    F3 --> F4[Fase 4: Workflow de Claims & Karma]
    F4 --> F5[Fase 5: Angular Router & Navigation]
    F5 --> F6[Fase 6: Media Storage & Uploads]
    F6 --> F7[Fase 7: Realtime con Firestore Listeners]
    F7 --> F8[Fase 8: Hardening, CORS & Errors]
    F8 --> F9[Fase 9: Despliegue Cloud Run & Hosting]
```

---

## 🟢 Fase 0 — Preparación de Firebase (Base de Infraestructura)

* **Objetivo:** Disponer de un proyecto Firebase activo en producción/desarrollo, con Firestore, Auth y Storage habilitados y sus credenciales cargadas de forma segura.
* **Prerrequisitos:** Cuenta en [Firebase Console](https://console.firebase.google.com/).

### Pasos:
1. Crear/Confirmar proyecto en Firebase Console.
2. **Habilitar Servicios:**
   - **Firestore Database:** Modo producción (reglas bloqueadas).
   - **Firebase Authentication:** Proveedor Email/Password como mínimo.
   - **Firebase Storage:** Bucket predeterminado activo.
3. **Generar Service Account JSON** para el backend NestJS (guardado fuera del repositorio git).
4. **Configurar variables de entorno (`backend/.env`):**
   ```env
   FIREBASE_PROJECT_ID=tu-proyecto
   FIREBASE_CLIENT_EMAIL=xxx@tu-proyecto.iam.gserviceaccount.com
   FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
   FIREBASE_STORAGE_BUCKET=tu-proyecto.appspot.com
   JWT_SECRET=un-secreto-largo-random
   JWT_EXPIRES_IN=7d
   FRONTEND_URL=http://localhost:4200
   ```
5. **Establecer reglas de seguridad de Firestore (`firestore.rules`):**
   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /{document=**} {
         allow read, write: if false; // Todo el tráfico se gestiona a través de NestJS Admin SDK
       }
     }
   }
   ```
* **✅ Criterio de hecho:** `npm run start:dev` en backend conecta exitosamente a Firestore real sin caer en la semilla de memoria.

---

## 🟢 Fase 1 — Migrar DatabaseStore a Firestore como Fuente Única de Verdad

* **Objetivo:** Eliminar la ambigüedad del estado híbrido en memoria. Firestore pasa a ser la fuente única de verdad (*Single Source of Truth*).
* **Prerrequisitos:** Fase 0 completada.

### Pasos:
1. Definir colecciones Firestore espejo: `users`, `posts`, `comments`, `collaborations`, `events`, `stickers`, `communities`.
2. Crear un repositorio genérico `FirestoreRepository<T>` reutilizable con operaciones CRUD estándar (`create`, `findById`, `findAll`, `update`, `delete`).
3. Refactorizar los servicios NestJS ([`users.service.ts`](file:///c:/Users/alfon/OneDrive/Documentos/Proyectos/Streamfollows/backend/src/modules/users/users.service.ts), [`posts.service.ts`](file:///c:/Users/alfon/OneDrive/Documentos/Proyectos/Streamfollows/backend/src/modules/posts/posts.service.ts), etc.) para reemplazar las referencias a `DatabaseStore` por llamadas a Firestore.
4. Mantener `DatabaseStore` únicamente como implementación inyectable para pruebas unitarias.
5. Ejecutar `FirebaseMigrationService` una única vez para poblar los datos semilla iniciales en Firestore.
* **✅ Criterio de hecho:** Al reiniciar el servidor backend, la información persiste de forma permanente en Firestore.

---

## 🟢 Fase 2 — Autenticación y Seguridad Real (Firebase Auth + Backend Guard)

* **Objetivo:** Asegurar que ningún endpoint sensible quede accesible sin un token de sesión válido.
* **Prerrequisitos:** Fase 1 completada.

### Pasos:
1. Implementar `FirebaseAuthGuard` en el backend NestJS utilizando `firebase-admin.auth().verifyIdToken(token)`.
2. Aplicar `@UseGuards(FirebaseAuthGuard)` en endpoints mutables (`POST /posts`, `POST /posts/:id/claim`, `POST /collaborations`, `PATCH /users/:id`).
3. Al registrar un usuario, crear en paralelo el documento perfil en Firestore (`users/{uid}`) conservando los campos del negocio (`karma`, `reputationScore`, etc.).
4. En el Frontend Angular, sustituir `AuthModalComponent` para conectarse con Firebase Auth SDK e implementar un `AuthInterceptor` para adjuntar `Authorization: Bearer <idToken>` automáticamente en cada llamada HTTP.
* **✅ Criterio de hecho:** Peticiones HTTP a rutas protegidas sin encabezado `Authorization` devuelven `401 Unauthorized`; con token válido responden `200 OK`.

---

## 🟢 Fase 3 — DTOs y Validación con Class-Validator

* **Objetivo:** Garantizar la integridad de los datos que ingresan al sistema evitando esquemas malformados.
* **Prerrequisitos:** Fase 2 completada.

### Pasos:
1. Instalar paquetes: `npm install class-validator class-transformer` en el backend.
2. Definir clases DTO por entidad (`CreatePostDto`, `RegisterUserDto`, `CreateCommentDto`, `CreateCollaborationDto`) con decoradores de validación (`@IsString()`, `@IsEnum()`, `@Min()`, `@Max()`).
3. Habilitar la tubería de validación global en NestJS [`main.ts`](file:///c:/Users/alfon/OneDrive/Documentos/Proyectos/Streamfollows/backend/src/main.ts):
   ```typescript
   app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
   ```
* **✅ Criterio de hecho:** Un payload con propiedades no declaradas o valores fuera de rango responde `400 Bad Request` sin tocar la base de datos.s fuera de rango responde `400 Bad Request` sin tocar la base de datos.

---

## 🟢 Fase 4 — Workflow Real de Verificación de Claims (Sistema Económico del Karma)

* **Objetivo:** Desacoplar la entrega automática de Karma exigiendo la aprobación explícita del creador de la campaña.
* **Prerrequisitos:** Fase 3 completada.

### Pasos:
1. Ajustar el estado inicial de un apoyo (*claim*) a `PENDING`.
2. Estructurar modelo de claims en subcolecciones o documentos Firestore:
   ```typescript
   interface SupportClaim {
     id: string;
     postId: string;
     userId: string;
     proofUrl?: string;
     status: 'PENDING' | 'APPROVED' | 'REJECTED';
     createdAt: Date;
   }
   ```
3. Implementar endpoint protegido `PATCH /api/posts/:postId/claims/:claimId/verify` restringido al autor del post.
4. Procesar la acreditación de Karma mediante transacciones Firestore atómicas (`firestore.runTransaction`) para evitar inconsistencias por peticiones concurrentes.
5. Desarrollar en el Frontend el componente `ClaimVerificationPanel` dentro del Dashboard del creador para revisar capturas de prueba y aprobar/rechazar solicitudes.
* **✅ Criterio de hecho:** El Karma se acredita únicamente tras la aprobación del autor y el saldo no sufre duplicaciones ante llamadas simultáneas.

---

## 🟢 Fase 5 — Angular Router (Enrutamiento y Navegación SPA)

* **Objetivo:** Proporcionar navegación por rutas reales en la barra del navegador con deep-linking y guardias de navegación.
* **Prerrequisitos:** Fase 4 completada.

### Pasos:
1. Configurar las rutas principales en [`app.routes.ts`](file:///c:/Users/alfon/OneDrive/Documentos/Proyectos/Streamfollows/frontend/src/app/app.routes.ts):
   ```typescript
   export const routes: Routes = [
     { path: 'feed', component: FeedComponent },
     { path: 'dashboard', component: CreatorDashboardComponent, canActivate: [AuthGuard] },
     { path: 'community/:slug', component: CommunityComponent },
     { path: 'collaborations', component: CollaborationsComponent },
     { path: 'events', component: EventsComponent },
     { path: '', redirectTo: 'feed', pathMatch: 'full' },
   ];
   ```
2. Crear `AuthGuard` en Angular para proteger el acceso al Dashboard.
3. Reemplazar la orquestación basada en variables booleanas en `AppComponent` por la directiva `<router-outlet>`.
4. Actualizar enlaces en `HeaderComponent` y `SidebarNavComponent` hacia directivas `routerLink`.
* **✅ Criterio de hecho:** Acceder directamente vía URL (ej. `/dashboard`) carga la vista adecuada o redirige a login si no existe sesión activa.

---

## 🟢 Fase 6 — Almacenamiento de Media con Firebase Storage

* **Objetivo:** Gestión real de imágenes para avatares de perfil, banners de campañas y comprobantes de apoyo (*proofUrl*).
* **Prerrequisitos:** Fase 5 completada.

### Pasos:
1. Crear endpoint de carga en backend `POST /api/media/upload` procesando multipart form data (Multer en memoria) y enviando el archivo a Firebase Storage vía Admin SDK.
2. Definir políticas de acceso en `storage.rules`:
   - Avatares e imágenes públicas: lectura pública.
   - Capturas de pruebas de apoyo (*proofUrl*): lectura restringida al creador de la campaña y al usuario que realizó la acción.
3. Crear componente `FileUploaderComponent` en Angular y vincularlo al modal de perfil, creación de campaña y formulario de claim.
* **✅ Criterio de hecho:** Las imágenes se cargan correctamente en Firebase Storage y retornan URLs accesibles según los permisos configurados.

---

## 🟢 Fase 7 — Actualización en Tiempo Real mediante Firestore Listeners

* **Objetivo:** Sincronización automática del estado del feed, comentarios y saldo de Karma sin recargas de página ni polling.
* **Prerrequisitos:** Fase 6 completada.

### Pasos:
1. Implementar suscripciones reactivas en el Frontend Angular mediante los escuchadores de Firestore (`onSnapshot` / `collectionData` de `@angular/fire/firestore`).
2. Sincronizar el feed global de publicaciones en [`StreamfollowsService`](file:///c:/Users/alfon/OneDrive/Documentos/Proyectos/Streamfollows/frontend/src/app/services/streamfollows.service.ts).
3. Escuchar en tiempo real las actualizaciones del documento `users/{uid}` para reflejar variaciones del contador de Karma en el encabezado inmediatamente.
* **✅ Criterio de hecho:** Las interacciones realizadas en una pestaña del navegador se reflejan al instante en otras sesiones abiertas sin requerir refresco de pantalla.

---

## 🟢 Fase 8 — Endpoints, Configuración de Entornos y Manejo de Errores

* **Objetivo:** Endurecimiento de seguridad y estandarización del manejo de excepciones previo a producción.
* **Prerrequisitos:** Fase 7 completada.

### Pasos:
1. Restringir la política CORS en NestJS [`main.ts`](file:///c:/Users/alfon/OneDrive/Documentos/Proyectos/Streamfollows/backend/src/main.ts):
   ```typescript
   app.enableCors({ origin: process.env.FRONTEND_URL, credentials: true });
   ```
2. Crear un filtro de excepciones global `HttpExceptionFilter` para estandarizar los objetos de respuesta de error (`{ statusCode, message, timestamp }`) y prevenir filtrado de trazas internas.
3. Asegurar que las claves de servicio no se incluyan en el control de versiones (verificación de `.gitignore`).
* **✅ Criterio de hecho:** Peticiones desde dominios no autorizados son bloqueadas por el navegador y los errores 500 no muestran detalles internos del servidor.

---

## 🟢 Fase 9 — Despliegue en Producción

* **Objetivo:** Publicación del sistema en infraestructura de la nube accesible públicamente.
* **Prerrequisitos:** Fases 0 a 8 completadas y verificadas.

### Pasos:
1. **Frontend (Angular):** Despliegue en **Firebase Hosting**:
   ```bash
   firebase deploy --only hosting
   ```
2. **Backend (NestJS):** Despliegue en **Google Cloud Run** o **Firebase Cloud Functions**:
   - Compilación del contenedor Docker o ejecutable de producción (`npm run build`).
   - Carga de variables de entorno mediante administradores de secretos (Secret Manager).
3. Configurar redirecciones (*rewrites*) en `firebase.json` para enrutar `/api/**` hacia el backend desplegado bajo el mismo dominio de producción.
* **✅ Criterio de hecho:** Plataforma en vivo en su dominio final con autenticación real, persistencia en Firestore y almacenamiento funcional.

---

*Streamfollows — Plan de ejecución hacia producción listo para ser implementado paso a paso.*
