# Documentación Técnica y Académica — Smart-Leaf v2.1

> **Contexto Académico:** Seminario Integrador / Diseño de Sistemas de Información — UTN FRT  
> **Enfoque metodológico:** UP Ágil + Scrum + XP + Larman + Sommerville + Pressman + Kendall & Kendall  
> **Directorio del producto:** `SmartLeaf-v2/` *(el prototipo heredado en `SmartLeaf/` se mantiene intacto como referencia histórica AS-IS)*

---

## 1. Propósito del Sistema

**Smart-Leaf** es una aplicación web mobile-first (PWA) orientada al **acompañamiento personalizado de huertas urbanas y jardinería doméstica en Argentina**. A diferencia de catálogos genéricos en inglés, el sistema adapta sus recomendaciones según la **región climática** (`NOA`, `LITORAL`, `CENTRO`, `CUYO`, `PATAGONIA`), el **tipo de vivienda** (`DEPARTAMENTO_INTERIOR`, `DEPARTAMENTO_BALCON`, `CASA_PATIO`) y el **nivel de sol** (`BAJO`, `MEDIO`, `ALTO`), priorizando la **flora autóctona** e incorporando un módulo social híbrido basado en amistades aceptadas y visita de huertas en modo lectura.

---

## 2. Índice de Documentación

| Documento | Contenido principal |
| :--- | :--- |
| [SPRINT_1.md](./SPRINT_1.md) | Base arquitectónica TypeScript, esquema SQLite (7 tablas), seguridad (`scrypt` + JWT `HttpOnly`), registro en 2 pasos, perfil de entorno y pruebas TDD iniciales. |
| [SPRINT_2.md](./SPRINT_2.md) | Ingestión de **1.993 especies reales** de Argentina (iNaturalist), Guía interactiva con búsqueda/paginación, CRUD de Mi Huerta + historial de cuidados, Agenda Hoy + Open-Meteo, Amigos/Visitas, suite unitaria y preparación Docker. |
| [SPRINT_3.md](./SPRINT_3.md) | Asistente **Plantie** sin costo externo (**Motor Experto Local + 12 reglas** + adaptador opcional **Ollama**), **Escáner Visual HSV** en navegador y pruebas TDD de diagnóstico/visión. |
| [DESPLIEGUE_PRODUCCION.md](./DESPLIEGUE_PRODUCCION.md) | Vista de Despliegue, opciones de hosting (Render/Railway/Fly.io con `Dockerfile`, Vercel + PostgreSQL/Turso, VPS Docker), migración a PostgreSQL, variables de entorno (`AI_MODE`), healthcheck (`/api/health`) y checklist de seguridad operativa. |

---

## 3. Estado de Avance por Sprint

| Sprint | Objetivo | Estado | Evidencia verificable |
| :--- | :--- | :---: | :--- |
| **Sprint 1** | Base Next.js 15 + Prisma + Auth + Perfil ambiental + Shell mobile-first | Completado | 12 pruebas passing (`auth-profile`, `security`, `schemas`), build limpio |
| **Sprint 2** | Catálogo real de 1.993 especies + Guía + Mi Huerta CRUD + Hoy/Clima + Amigos/Visitas + Suite Unitaria + Docker | Completado | 34 pruebas passing (`24` unitarias + `10` de integración en `10` suites), `typecheck`, `lint`, `build` y humo HTTP `/api/health` |
| **Sprint 3** | Asistente Plantie local (12 reglas + adaptador Ollama opcional) + Escáner visual HSV local + Docs y V&V | Completado | 49 pruebas passing (`36` unitarias + `13` de integración en `14` suites), `typecheck`, `lint`, `build` y humo HTTP en vivo |

---

## 4. Pila de Producto (Product Backlog — Formato UTN FRT)

| ID | Nombre | Importancia | Estimación (pts) | Cómo probarlo | Notas |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **PB-01** | Registro en 2 pasos con perfil climático y vivienda | Alta | 5 | Completar `/register` y verificar `POST /api/auth/register` (`201`) + cookie `HttpOnly` + redirección a `/guia` | Implementado en Sprint 1 (`RegisterSchema`, `AuthService`) |
| **PB-02** | Autenticación segura y protección de rutas Edge | Alta | 5 | Probar `POST /api/auth/login` con credenciales válidas (`200`) e inválidas (`401`); acceder a `/huerta` sin cookie -> redirección a `/login` | Implementado en Sprint 1 (`scryptSync`, `jose` HS256, `middleware.ts`) |
| **PB-03** | Edición de espacio ambiental y privacidad social | Alta | 3 | Modificar región/vivienda/sol o visibilidad en `/perfil` y verificar persistencia vía `PATCH /api/profile` | Implementado en Sprint 1 (`ProfileService`, `ProfileForm`) |
| **PB-04** | Catálogo botánico argentino (+1.000 especies reales) | Alta | 8 | Ejecutar `npm run db:seed` y consultar `GET /api/species?compatibles=false` -> `total >= 1000` (`1.993` reales, `1.001` autóctonas) | Implementado en Sprint 2 (`fetch-species-catalog.ts` + `especies-catalog.json`) |
| **PB-05** | Guía interactiva filtrada por clima, vivienda, sol y categoría | Alta | 5 | Buscar `"Burrito"`, alternar *"Compatibles"* vs *"Todas"*, filtrar *"Solo autóctonas"* y paginar en `/guia` y `/guia/[id]` | Implementado en Sprint 2 (`CatalogService`, `CatalogExplorer`) |
| **PB-06** | Gestión completa de Mi Huerta e historial de cuidados | Alta | 8 | Crear, editar, regar y eliminar planta en `/huerta`; registrar evento `RIEGO`/`PODA` en `/huerta/[id]` | Implementado en Sprint 2 (`GardenService`, `GardenManager`, `CareLogPanel`) |
| **PB-07** | Agenda Hoy interactiva y pronóstico regional gratuito | Media | 5 | Marcar **"Regada"** en `/hoy` -> recalcula `proximoRiego`; validar tarjeta Open-Meteo y degradación graceful sin red | Implementado en Sprint 2 (`TodayChecklist`, `WeatherService`) |
| **PB-08** | Módulo social híbrido: solicitudes y visita de huertas | Media | 5 | Buscar `@usuario`, aceptar solicitud en `/amigos`, visitar `/amigos/[username]` y verificar bloqueo cuando `huertaVisibleAmigos=false` | Implementado en Sprint 2 (`FriendsService`, `FriendsManager`) |
| **PB-09** | Preparación operativa para despliegue en la nube | Alta | 3 | Consultar `GET /api/health` (`200`, `database: "connected"`), verificar cabeceras de seguridad y construir imagen con `Dockerfile` | Implementado en Sprint 2 (`api/health`, `next.config.ts`, `Dockerfile`) |
| **PB-10** | Diagnóstico local de síntomas (12 reglas) y asistente Plantie (Motor local + Ollama opcional) | Media | 8 | Seleccionar síntoma + sustrato o consultar en `/plantie` y validar persistencia en `AnalisisDiagnostico` sin API paga | Implementado en Sprint 3 (`DiagnosticService`, `plantieEngine.ts`, `OllamaAdapter.ts`) |
| **PB-11** | Escáner visual foliar en navegador (Canvas HSV sin costo externo) | Media | 8 | Analizar hoja o muestra demo en `/escanear` y guardar lectura en `/api/scanner` | Implementado en Sprint 3 (`localLeafAnalyzer.ts`, `LocalPlantScanner.tsx`) |

---

## 5. Pirámide de Verificación y Validación (V&V — Sommerville)

En `SmartLeaf-v2/` se separa explícitamente la ejecución rápida y determinista (**pruebas unitarias puras**) de la validación contra base de datos SQLite (**pruebas de integración**) y de la verificación integral de extremo a extremo:

| Nivel de Prueba | Comando | Cantidad | Alcance real verificado |
| :--- | :--- | :---: | :--- |
| **Unitarias puras** | `npm run test:unit` | 9 archivos (`36` tests) | Hashing `scrypt`, JWT `jose`, esquemas Zod, cálculo/estado de riego, filtros/paginación del catálogo, Open-Meteo mockeado, errores HTTP, visión local HSV, motor Plantie y fallback Ollama. |
| **Integración (BD)** | `npm run test:integration` | 5 archivos (`13` tests) | Persistencia y aislamiento multiusuario contra SQLite (`AuthService`, `ProfileService`, `CatalogService` con 1.993 especies, `GardenService`, `FriendsService` y `DiagnosticService`). |
| **Inspección estática** | `npm run typecheck` y `npm run lint` | 100% del proyecto | Verificación estricta TypeScript (`tsc --noEmit`) y reglas ESLint Next.js (`✔ No ESLint warnings or errors`). |
| **Compilación y Humo HTTP** | `npm run build` + `next start` | App Router completo | Generación de artefactos Next.js 15 y prueba HTTP en vivo sobre servidor de producción (`/api/health`, auth, catálogo, CRUD huerta, amigos, Plantie, escáner y vistas SSR). |
