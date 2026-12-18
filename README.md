# Smart-Leaf v2.1 — Tu Guía Inteligente de Jardinería

Aplicación web mobile-first (**PWA**) orientada al cuidado de plantas domésticas y huertos urbanos en Argentina, desarrollada en **TypeScript Full-Stack** como reingeniería académica para **Seminario Integrador (UTN FRT)**.

---

## Características Principales

- **Guía Botánica Personalizada (`/guia`):** Catálogo local con **1.993 especies reales de Argentina** (`1.001` autóctonas), filtrable por región climática (`NOA`, `LITORAL`, `CENTRO`, `CUYO`, `PATAGONIA`), tipo de vivienda (`DEPARTAMENTO_INTERIOR`, `DEPARTAMENTO_BALCON`, `CASA_PATIO`), nivel de luz solar, categoría y búsqueda paginada en SQLite.
- **Mi Huerta y Agenda Hoy (`/huerta`, `/hoy`):** CRUD completo de plantas propias, historial de cuidados (`RIEGO`, `PODA`, `FERTILIZACION`, `TRASPLANTE`, `OBSERVACION`), cálculo automático de próximo riego en 1 clic y pronóstico regional gratuito con **Open-Meteo**.
- **Asistente Plantie (`/plantie`):** Consultor agronómico local de costo cero con **12 reglas deterministas**, cruce con el catálogo y adaptador opcional hacia **Ollama** (`qwen2.5:1.5b`) con fallback automático.
- **Escáner Visual Local (`/escanear`):** Análisis cromático **RGB → HSV** en `<canvas>` directamente en el navegador (privacidad total sin subir fotos a APIs pagas).
- **Social Híbrido (`/amigos`):** Búsqueda por `@usuario`, solicitudes de amistad y visita de huertas en modo lectura respetando la privacidad (`huertaVisibleAmigos`).

---

## Stack Tecnológico

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript 5
- **Estilos:** Tailwind CSS v4 + Lucide Icons
- **Base de Datos y ORM:** Prisma 6 + SQLite (`prisma/dev.db`)
- **Validación y Seguridad:** Zod, `crypto.scryptSync` (salt aleatorio), JWT `jose` (`HttpOnly`, `SameSite=Lax`) y Middleware Edge
- **Pruebas:** Vitest (unitarias puras e integración contra SQLite)
- **Despliegue:** `Dockerfile` multi-stage standalone + healthcheck `/api/health`

---

## Instalación y Puesta en Marcha Local

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar variables de entorno
cp .env.example .env

# 3. Generar Prisma Client, aplicar migraciones y cargar el catálogo (1.993 especies)
npx prisma generate
npx prisma migrate dev
npm run db:seed

# 4. Iniciar en modo desarrollo
npm run dev
```

Abrí `http://localhost:3000` en tu navegador.

### Cuentas Demo Sembradas
- **Principal:** `demo@smartleaf.app` / `SmartLeaf123!` (`@julian_tuc` — Tucumán, NOA, Departamento con balcón)
- **Amiga aceptada:** `sofia@smartleaf.app` / `SmartLeaf123!` (`@sofia_patio` — Yerba Buena, NOA, Casa con patio)
- **Solicitud pendiente:** `mateo@smartleaf.app` / `SmartLeaf123!` (`@mateo_balcon` — Mendoza, Cuyo, Departamento interior)

---

## Scripts de Calidad y Pruebas

```bash
npm run test:unit         # 9 archivos / 36 pruebas unitarias puras (sin BD)
npm run test:integration  # 5 archivos / 13 pruebas de integración (SQLite)
npm test                  # Suite completa (14 archivos / 49 pruebas)
npm run typecheck         # Verificación estricta TypeScript (tsc --noEmit)
npm run lint              # ESLint Next.js
npm run build             # Build de producción
```

---

## Documentación Académica y Técnica (UTN FRT)

- [Índice General y Product Backlog](./docs/README.md)
- [Sprint 1 — Base Arquitectónica, Seguridad y Perfil Ambiental](./docs/SPRINT_1.md)
- [Sprint 2 — Catálogo de 1.993 Especies, Mi Huerta, Agenda Hoy y Amigos](./docs/SPRINT_2.md)
- [Sprint 3 — Plantie Local (Motor Experto + Ollama) y Escáner Visual HSV](./docs/SPRINT_3.md)
- [Guía de Arquitectura y Despliegue a Producción](./docs/DESPLIEGUE_PRODUCCION.md)
