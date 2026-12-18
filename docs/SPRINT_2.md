# Sprint 2 — Catálogo de 1.993 Especies, Mi Huerta CRUD, Agenda + Clima y Amigos

> **Estado:** Completado (verificado)  
> **Meta del Sprint:** Escalar la base botánica a **>= 1.000 especies reales de Argentina**, habilitar la exploración interactiva con búsqueda y paginación en SQLite, implementar el CRUD completo de **Mi Huerta** con historial de cuidados, activar la **Agenda Hoy** con integración climática gratuita (**Open-Meteo**), completar el modo **Social Híbrido** (solicitudes y visita de huertas), cubrir la lógica pura con pruebas unitarias y dejar la aplicación lista para despliegue.

---

## 1. Catálogo Botánico Real de +1.000 Especies (`1.993` en SQLite)

### Pipeline de Ingestión Offline (`scripts/fetch-species-catalog.ts`)
Para evitar latencia externa, límites de cuota en tiempo real o fallos durante una defensa o despliegue, se implementó un pipeline reproducible que consulta la API pública de **iNaturalist** una vez y persiste un catálogo JSON versionado dentro del repositorio:

```mermaid
flowchart LR
  INat["API iNaturalist v1 (place_id 7190 Argentina, taxon Plantae)"] -->|"Consultas nacionales y por provincia"| Script["Script fetch-species-catalog.ts"]
  Flagship["16 Fichas Curadas (prisma/flagship-species.ts)"] -->|"Fusión prioritaria"| Script
  Script -->|"Clasificación botánica y regiones"| Json["Catálogo Versionado (prisma/data/especies-catalog.json)"]
  Json -->|"Seed idempotente en lotes de 200"| SQLite["Tabla Especie en SQLite (1.993 filas)"]
```

- **Volumen real sembrado:** **1.993 especies**, de las cuales **1.001 son autóctonas/nativas de Argentina**.
- **Regiones cubiertas:** `NOA`, `LITORAL`, `CENTRO`, `CUYO`, `PATAGONIA`.
- **Optimización SQLite:** Se añadieron índices en `prisma/schema.prisma` (migración `20261210140347_sprint2_catalog_indexes`) sobre `esAutoctona`, `categoria`, `solRequerido`, `aptoDepartamento`, `nombreComun`, `PlantaUsuario(usuarioId, proximoRiego)`, `EventoCuidado(plantaUsuarioId, fecha)` y `Amistad(destinatarioId, estado)`.
- **Idempotencia:** Al ejecutar `npm run db:seed` reiteradas veces, solo inserta filas nuevas y actualiza las 16 especies curadas flagship sin duplicar datos ni romper relaciones.

---

## 2. Módulos Funcionales Implementados (AS-IS)

### A. Guía Interactiva de Plantas (`/guia` y `/guia/[id]`)
- **Funcionalidad:** Búsqueda en vivo (`nombreComun`, `nombreCientifico`, `descripcion`), alternancia entre *"Compatibles con mi espacio"* y *"Todas (1.993)"*, filtro *"Solo autóctonas"*, filtro por categoría, paginación del servidor (hasta 50 ítems por página, default 24) y ficha botánica completa en `/guia/[id]`.
- **Resiliencia visual:** `SpeciesImage.tsx` carga las fotografías reales con `loading="lazy"` y degrada automáticamente a `/icon.svg` ante ausencia de conectividad (`onError`).
- **Acceso rápido a Huerta:** Botón reutilizable `AddToGardenButton.tsx` con modal ligero para definir apodo, ubicación y frecuencia inicial.

### B. Mi Huerta CRUD e Historial (`/huerta` y `/huerta/[id]`)
- **Funcionalidad:** Alta de plantas vinculadas a cualquier especie del catálogo (con autocompletado sobre `/api/species`) o plantas personalizadas, edición de apodo/ubicación/frecuencia/estado de salud (`SALUDABLE`, `ATENCION`, `ENFERMA`), eliminación con confirmación (Principio de Recuperabilidad de Sommerville), riego rápido en 1 clic y registro detallado de eventos (`RIEGO`, `PODA`, `FERTILIZACION`, `TRASPLANTE`, `OBSERVACION`) en `/huerta/[id]`.

### C. Agenda Hoy y Clima Regional (`/hoy`)
- **Funcionalidad:** Agrupa plantas atrasadas y pendientes del día (`proximoRiego <= fin del día`), permite marcar **"Regada"** en 1 clic actualizando fecha y próximo riego en BD, y consulta el pronóstico actual de **Open-Meteo** (`WeatherService.ts`, cacheado 30 minutos con timeout de 3 segundos y degradación graceful sin conexión) para emitir una recomendación práctica de riego en español.

### D. Social Híbrido: Amigos y Visita de Huertas (`/amigos` y `/amigos/[username]`)
- **Funcionalidad:** Búsqueda de usuarios por `@username`, nombre o ciudad; envío, aceptación, rechazo y cancelación de solicitudes; visita en modo **solo lectura** de la huerta de amigos aceptados respetando el flag de privacidad `huertaVisibleAmigos`; y botón **"Plantar"** para copiar una especie observada en la huerta de un amigo hacia la huerta propia.
- **Datos demo sembrados:** `@julian_tuc` (`demo@smartleaf.app`), `@sofia_patio` (`sofia@smartleaf.app`, amistad `ACEPTADA`) y `@mateo_balcon` (`mateo@smartleaf.app`, solicitud `PENDIENTE` hacia Julián).

---

## 3. Diagramas de Interacción y Contratos de Operación

### Secuencia: Registrar Riego Transaccional (`POST /api/plants/[id]/events`)
```mermaid
sequenceDiagram
  actor U as "Usuario"
  participant UI as "TodayChecklist / GardenManager"
  participant API as "Route Handler (/api/plants/[id]/events)"
  participant GS as "GardenService"
  participant DB as "SQLite (Prisma Transaction)"

  U->>UI: "Presiona botón Regada"
  UI->>API: "POST { tipo: 'RIEGO' }"
  API->>API: "Valida sesión JWT y createCareEventSchema"
  API->>GS: "registerCareEvent(userId, plantId, input)"
  GS->>DB: "Verifica propiedad de PlantaUsuario"
  GS->>DB: "INSERT EventoCuidado + UPDATE ultimoRiego y proximoRiego"
  DB-->>GS: "Retorna event y plant actualizados"
  GS-->>API: "HTTP 201 JSON"
  API-->>UI: "Actualiza estado y refresca lista"
```

### Contrato de Operación: `GardenService.registerCareEvent(userId, plantId, input)`
- **Referencias cruzadas:** CU Gestión de Cuidados (`/hoy`, `/huerta`, `/huerta/[id]`).
- **Precondiciones:** Existe `PlantaUsuario` con `id = plantId` y `usuarioId = userId`; `input` cumple `createCareEventSchema`.
- **Postcondiciones (declarativas):**
  - Se creó una instancia `e` de `EventoCuidado` asociada a `plantaUsuarioId = plantId` con `tipo = input.tipo`.
  - Si `input.tipo === "RIEGO"`, se modificó `ultimoRiego = ahora` y `proximoRiego = ahora + frecuenciaRiegoDias días` en dicha `PlantaUsuario` dentro de la misma transacción atómica.

### Contrato de Operación: `FriendsService.getFriendGarden(viewerId, username)`
- **Referencias cruzadas:** CU Visitar Huerta de Amigo (`/amigos/[username]`, `GET /api/friends/garden/[username]`).
- **Precondiciones:** Existe usuario destino con `username` normalizado; existe asociación `Amistad` con `estado = "ACEPTADA"` entre `viewerId` y el destinatario (o `viewerId` es el mismo usuario).
- **Postcondiciones (declarativas):**
  - Si `huertaVisibleAmigos === false` (y no es consulta propia), retorna `visible = false` y colección vacía sin exponer plantas.
  - Si `huertaVisibleAmigos === true`, retorna `visible = true` y la lista de `PlantaUsuario` del amigo junto con su `Especie`.

---

## 4. Patrones de Diseño Aplicados (GRASP y GoF)

| Patrón | Categoría | Aplicación concreta en `SmartLeaf-v2` |
| :--- | :--- | :--- |
| **Controlador** | GRASP | Cada Route Handler (`src/app/api/**`) recibe peticiones HTTP, verifica sesión y esquema Zod, y delega la lógica de negocio a servicios sin acoplarse a la UI. |
| **Experto en Información** | GRASP | `watering.ts` (`calculateNextWateringDate`, `getWateringStatus`) y `catalogQuery.ts` encapsulan las reglas de dominio sobre fechas de riego y criterios de compatibilidad. |
| **Alta Cohesión / Bajo Acoplamiento** | GRASP | Servicios segregados por agregado (`AuthService`, `ProfileService`, `CatalogService`, `GardenService`, `FriendsService`, `WeatherService`). |
| **Variaciones Protegidas** | GRASP | `WeatherService.getRegionalWeather()` aísla la API externa Open-Meteo tras una interfaz tipada `RegionalWeather | null` con timeout de 3 s. |
| **Adaptador / Fachada** | GoF | `handleServiceError()` en `httpError.ts` traduce excepciones de dominio (`ServiceError`) en respuestas `NextResponse` HTTP uniformes, ocultando trazas internas ante errores 500. |
| **Singleton** | GoF | `src/lib/db.ts` reutiliza una única instancia de `PrismaClient` en `globalThis` durante desarrollo para evitar agotamiento de conexiones SQLite. |

---

## 5. Catálogo Completo de Endpoints REST (Sprint 1 + Sprint 2)

| Método y Ruta | Propósito | Códigos HTTP |
| :--- | :--- | :--- |
| `GET /api/health` | Estado del servicio y conectividad SQLite (`speciesCount`) | `200`, `503` |
| `POST /api/auth/register` | Registro de cuenta + perfil ambiental + cookie JWT | `201`, `400`, `409` |
| `POST /api/auth/login` | Inicio de sesión + cookie JWT `HttpOnly` | `200`, `400`, `401` |
| `POST /api/auth/logout` | Cierre de sesión limpiando cookie | `200` |
| `GET /api/auth/me` | Datos públicos del usuario autenticado | `200`, `401`, `404` |
| `GET` / `PATCH /api/profile` | Consulta y actualización de entorno y privacidad | `200`, `400`, `401`, `404` |
| `GET /api/species` | Búsqueda paginada y filtrada sobre 1.993 especies | `200`, `401`, `404` |
| `GET /api/species/[id]` | Detalle completo de una especie | `200`, `401`, `404` |
| `GET` / `POST /api/plants` | Listado de huerta propia y alta de planta | `200`, `201`, `400`, `401`, `404` |
| `GET` / `PATCH` / `DELETE /api/plants/[id]` | Detalle, edición y baja de planta propia | `200`, `400`, `401`, `403`, `404` |
| `POST /api/plants/[id]/events` | Registro de cuidado (`RIEGO` recalcula próximo riego) | `201`, `400`, `401`, `403`, `404` |
| `GET /api/friends` | Resumen de amigos/solicitudes o búsqueda con `?q=` | `200`, `401` |
| `POST /api/friends/request` | Envío de solicitud por `@username` | `201`, `400`, `401`, `404`, `409` |
| `PATCH` / `DELETE /api/friends/[id]` | Aceptar/rechazar solicitud o eliminar amistad | `200`, `400`, `401`, `403`, `404` |
| `GET /api/friends/garden/[username]` | Visita de huerta ajena verificando amistad y privacidad | `200`, `401`, `403`, `404` |

---

## 6. Matriz de Pruebas Unitarias y de Integración (`SmartLeaf-v2/tests/`)

| Archivo | Tipo | Casos | Qué verifica |
| :--- | :--- | :---: | :--- |
| `tests/unit/security.test.ts` | Unitaria | 4 | Hashing `scryptSync` con salt, rechazo de claves/formatos inválidos, firma y validación JWT `jose`. |
| `tests/unit/schemas.test.ts` | Unitaria | 4 | Validación y normalización de `RegisterSchema`, `LoginSchema` y `EnvProfileSchema`. |
| `tests/unit/plant-friend-schemas.test.ts` | Unitaria | 6 | Validación de `createPlantSchema`, `updatePlantSchema`, `createCareEventSchema`, `friendRequestSchema` y `respondFriendSchema`. |
| `tests/unit/watering.test.ts` | Unitaria | 2 | Cálculo exacto de próximo riego (`calculateNextWateringDate`) y clasificación de estados (`ATRASADA`, `HOY`, `MANANA`, `FUTURO`). |
| `tests/unit/catalog-query.test.ts` | Unitaria | 4 | Normalización de paginación (`clampPagination`) y construcción de cláusulas Prisma (`buildSpeciesWhereClause`) por vivienda, región y sol. |
| `tests/unit/weather-and-errors.test.ts` | Unitaria | 4 | Consejos climáticos por umbral, cliente Open-Meteo con mock de `fetch` y mapeo seguro de errores HTTP en `handleServiceError`. |
| `tests/integration/auth-profile.test.ts` | Integración | 4 | Registro, detección de duplicados, login y actualización de perfil sobre SQLite. |
| `tests/integration/catalog.test.ts` | Integración | 4 | Verificación de `>= 1000` especies en SQLite, búsqueda, paginación sin solapamientos, filtro autóctonas y compatibilidad espacial/climática. |
| `tests/integration/garden.test.ts` | Integración | 1 | Ciclo completo CRUD de planta + evento `RIEGO` transaccional + aislamiento de permisos entre usuarios. |
| `tests/integration/friends.test.ts` | Integración | 1 | Búsqueda, auto-solicitud bloqueada, duplicados, aceptación, control de privacidad `huertaVisibleAmigos` y eliminación. |

---

## 7. Alcance Planificado para el Sprint 3 (TO-BE)
1. **Asistente Plantie (`/plantie`):** Motor local determinista sobre las 6 reglas de `ReglaDiagnostico` + adaptador opcional a Gemini API (`GEMINI_API_KEY`) en modo híbrido y registro de historial en `AnalisisDiagnostico`.
2. **Escáner de Plantas (`/escanear`):** Inferencia local en el navegador mediante **TensorFlow.js** (privacidad y funcionamiento offline) con fallback opcional a IA externa.
