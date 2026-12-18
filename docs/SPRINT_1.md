# Sprint 1 — Base Arquitectónica, Seguridad y Perfil Ambiental

> **Estado:** Completado (verificado)  
> **Meta del Sprint:** Reemplazar la arquitectura fragmentada anterior por un monolito modular unificado en **TypeScript (Next.js 15 App Router + Prisma + SQLite)**, implementando autenticación segura, registro contextualizado en 2 pasos, perfil climático/habitacional y pruebas TDD iniciales.

---

## 1. Alcance e Historias de Usuario Entregadas

1. **HU-01 (Registro guiado de entorno):** Como usuario nuevo, quiero crear mi cuenta indicando mi región climática en Argentina, ciudad, tipo de vivienda y nivel de luz solar, para que la guía adapte las plantas recomendadas desde el primer ingreso.
2. **HU-02 (Inicio y cierre de sesión seguros):** Como usuario registrado, quiero iniciar sesión con contraseña protegida y mantener mi sesión en cookie `HttpOnly`, para proteger mis plantas y datos personales.
3. **HU-03 (Edición de espacio y privacidad):** Como usuario, quiero actualizar mi tipo de vivienda, exposición solar o visibilidad de mi huerta para amigos desde `/perfil`.
4. **HU-04 (Navegación mobile-first):** Como usuario móvil, quiero moverme en un máximo de 2 clics entre las secciones principales mediante una barra inferior fija (`Guía`, `Hoy`, `Huerta`, `Cámara`, `Amigos`).

---

## 2. Arquitectura del Sistema (Vista Lógica y de Implementación)

Se adopta el patrón de **Arquitectura en Capas** combinado con el patrón **Controlador** (GRASP) en Route Handlers:

```mermaid
flowchart TD
  Client["Cliente Web PWA (React 19 + Tailwind CSS v4)"] --> MW["Edge Middleware (src/middleware.ts)"]
  MW -->|"Verifica JWT vía token.ts"| Pages["App Router SSR y Client Components"]
  Pages --> API["Route Handlers REST (src/app/api/**)"]
  API -->|"Validación Zod"| Services["Capa de Servicios (AuthService, ProfileService)"]
  Services -->|"ORM Tipado"| Prisma["Prisma Client (src/lib/db.ts)"]
  Prisma --> DB["Base de Datos SQLite (prisma/dev.db)"]
```

### Decisión Arquitectónica (Memorándum Técnico — Seguridad vs. Edge Runtime)
- **Asunto:** Separación de utilidades JWT entre Node.js y Edge Runtime.
- **Factores:** El `middleware.ts` de Next.js 15 se ejecuta en Edge Runtime y no admite importar `next/headers` (`cookies()`), mientras que los Route Handlers sí requieren manipular cookies `HttpOnly`.
- **Solución:** Se dividió la lógica criptográfica en [token.ts](file:///c:/Users/julia/OneDrive/Escritorio/Proyectos/Smartleaf/SmartLeaf-v2/src/server/security/token.ts) (puro Web Crypto vía `jose`, importable desde Edge) y [session.ts](file:///c:/Users/julia/OneDrive/Escritorio/Proyectos/Smartleaf/SmartLeaf-v2/src/server/security/session.ts) (adaptador sobre `cookies()` de `next/headers` para servidor).
- **Alternativa descartada:** Consultar SQLite directamente desde `middleware.ts` (incompatible con Edge Runtime y mayor latencia por request).

---

## 3. Modelo de Datos Relacional (7 Entidades en `prisma/schema.prisma`)

```mermaid
erDiagram
  Usuario ||--o{ PlantaUsuario : "posee"
  Usuario ||--o{ AnalisisDiagnostico : "solicita"
  Usuario ||--o{ Amistad : "envia o recibe"
  Especie ||--o{ PlantaUsuario : "clasifica"
  Especie ||--o{ ReglaDiagnostico : "define reglas para"
  PlantaUsuario ||--o{ EventoCuidado : "registra"
  PlantaUsuario ||--o{ AnalisisDiagnostico : "asocia"

  Usuario {
    string id PK
    string email UK
    string username UK
    string passwordHash
    string regionClimatica
    string ciudad
    string tipoVivienda
    string nivelSol
    boolean priorizarAutoctonas
    boolean huertaVisibleAmigos
  }

  Especie {
    string id PK
    string nombreComun
    string nombreCientifico UK
    string categoria
    boolean esAutoctona
    string regionesCompatibles
    boolean aptoDepartamento
    boolean aptoCasa
    string solRequerido
    int frecuenciaRiegoDias
  }

  PlantaUsuario {
    string id PK
    string usuarioId FK
    string especieId FK
    string apodo
    string ubicacion
    int frecuenciaRiegoDias
    datetime ultimoRiego
    datetime proximoRiego
    string estadoSalud
  }

  EventoCuidado {
    string id PK
    string plantaUsuarioId FK
    string tipo
    datetime fecha
    string notas
  }

  ReglaDiagnostico {
    string id PK
    string especieId FK
    string sintomaClave
    string sustratoEstado
    string causaProbable
    string accionInmediata
  }

  AnalisisDiagnostico {
    string id PK
    string usuarioId FK
    string plantaUsuarioId FK
    string origenMotor
    string resultadoDiagnostico
  }

  Amistad {
    string id PK
    string solicitanteId FK
    string destinatarioId FK
    string estado
  }
```

---

## 4. Casos de Uso y Contratos de Operación (Larman)

### CU-01: Registrar Usuario con Perfil Ambiental (`/register`)
- **Actor principal:** Visitante no autenticado.
- **Precondiciones:** El correo electrónico y `@username` no están registrados previamente.
- **Flujo Básico:**
  1. En el Paso 1 del asistente ([register/page.tsx](file:///c:/Users/julia/OneDrive/Escritorio/Proyectos/Smartleaf/SmartLeaf-v2/src/app/%28auth%29/register/page.tsx)), el usuario completa nombre, email, `@username` y contraseña.
  2. En el Paso 2, selecciona región climática (`NOA`, `LITORAL`, `CENTRO`, `CUYO`, `PATAGONIA`), ciudad, tipo de vivienda, nivel de sol y preferencia de autóctonas.
  3. El cliente envía `POST /api/auth/register`.
  4. El sistema valida con `RegisterSchema`, hashea la clave con `scryptSync` + salt aleatorio, crea el usuario, emite cookie JWT `smartleaf_session` (`HttpOnly`, `SameSite=Lax`) y redirige a `/guia`.
- **Extensiones:** Si email o `username` existen -> HTTP `409 Conflict`; si la validación falla -> HTTP `400 Bad Request` con errores por campo.

### Contrato de Operación: `AuthService.register(input: RegisterInput)`
- **Referencias cruzadas:** CU-01, `POST /api/auth/register`.
- **Precondiciones:** `input` validado sintácticamente mediante `RegisterSchema`.
- **Postcondiciones (declarativas):**
  - Se creó una nueva instancia `u` de `Usuario` con `passwordHash` generado mediante `scryptSync` (`salt:hash`).
  - Los atributos `email` y `username` quedan normalizados en minúsculas.
  - Se retorna `PublicUser` sin el atributo `passwordHash`.

### Contrato de Operación: `ProfileService.updateProfile(userId, input)`
- **Referencias cruzadas:** Edición de perfil ambiental (`/perfil`, `PATCH /api/profile`).
- **Precondiciones:** Existe una sesión válida para `userId` y `input` cumple `EnvProfileSchema`.
- **Postcondiciones (declarativas):**
  - Se modificaron los atributos `nombre`, `regionClimatica`, `ciudad`, `tipoVivienda`, `nivelSol`, `priorizarAutoctonas` y `huertaVisibleAmigos` del `Usuario` encontrado.

---

## 5. Diseño UI/UX y Lineamientos Aplicados (Pressman / Kendall & Kendall)
- **Paleta acotada (≤ 5 colores):** Verde primario `#2E7D32`, verde oscuro `#1B5E20`, fondo claro `#F7FAF7`, superficie blanca `#FFFFFF`, acento suave `#E8F5E9` y ámbar/rojo solo para estados de atención o error.
- **Regla de los 3 clics:** Acceso directo de 1 clic desde [BottomNav.tsx](file:///c:/Users/julia/OneDrive/Escritorio/Proyectos/Smartleaf/SmartLeaf-v2/src/components/BottomNav.tsx) a los 5 módulos principales y acceso directo desde [AppHeader.tsx](file:///c:/Users/julia/OneDrive/Escritorio/Proyectos/Smartleaf/SmartLeaf-v2/src/components/AppHeader.tsx) a `/perfil`.

---

## 6. Inventario de Artefactos y Verificación del Sprint 1

- **Seguridad y Dominio:** `src/server/domain/envTypes.ts`, `src/server/security/{password.ts,token.ts,session.ts}`, `src/lib/schemas/{auth.ts,profile.ts}`, `src/middleware.ts`.
- **Servicios y APIs:** `src/server/services/{AuthService.ts,ProfileService.ts}`, `src/app/api/auth/{register,login,logout,me}/route.ts`, `src/app/api/profile/route.ts`.
- **UI:** `(auth)/login`, `(auth)/register`, `(app)/layout`, `(app)/perfil`, `AppHeader`, `BottomNav`, `ProfileForm`.
- **Pruebas TDD creadas y verificadas en Sprint 1:**
  - `tests/unit/security.test.ts` (4 tests): hashing `scrypt` con salt aleatorio, rechazo de claves inválidas, firma y detección de manipulación JWT.
  - `tests/unit/schemas.test.ts` (4 tests): normalización y validación de `RegisterSchema`, `LoginSchema` y `EnvProfileSchema`.
  - `tests/integration/auth-profile.test.ts` (4 tests): registro, conflictos 409, login 200/401 y actualización de perfil contra SQLite.
  - **Resultado de cierre Sprint 1:** 3 archivos / 12 tests pasando (`0` fallos), `typecheck`, `lint`, `build` y prueba HTTP en vivo sobre `/login`, `/api/auth/me`, `/api/auth/login`, `/api/profile` y `/guia`.
