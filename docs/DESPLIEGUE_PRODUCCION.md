# Guía de Arquitectura y Despliegue a Producción — Smart-Leaf v2.1

> **Vista de Despliegue (UP / SAD)** y guía operativa para publicar **SmartLeaf-v2** en la nube manteniendo seguridad, persistencia de datos y verificación automática de salud.

---

## 1. Vista de Despliegue (Arquitectura Física Objetivo)

```mermaid
flowchart LR
  User["Navegador Móvil / PWA (HTTPS)"] -->|"TLS 1.3"| Proxy["Proxy Inverso / Edge CDN (Render, Railway o Vercel)"]
  Proxy -->|"HTTP interno :3000"| App["Contenedor Node.js 22 (Next.js 15 Standalone)"]
  App -->|"Prisma ORM"| DB["Persistencia (SQLite en Volumen o PostgreSQL / Turso)"]
  App -->|"HTTPS timeout 3s"| OpenMeteo["API Pública Open-Meteo"]
```

---

## 2. Opciones Recomendadas de Despliegue

### Opción A — Render / Railway / Fly.io con `Dockerfile` + Volumen Persistente *(Más simple y sin cambiar Prisma)*
Ideal para conservar **SQLite + el `Dockerfile` incluido** en `SmartLeaf-v2/Dockerfile` con costo mínimo o tier gratuito:
1. Subir la carpeta `SmartLeaf-v2` a GitHub (recordar que `prisma/dev.db` y `.env` están ignorados por `.gitignore`, mientras que `prisma/data/especies-catalog.json` sí queda versionado).
2. Crear un servicio **Docker Web Service** apuntando al directorio raíz `SmartLeaf-v2`.
3. Montar un **Persistent Disk / Volume** en `/app/data`.
4. Configurar las variables de entorno en la plataforma:
   - `NODE_ENV=production`
   - `DATABASE_URL="file:/app/data/smartleaf.db"`
   - `AUTH_SECRET="<cadena aleatoria >= 32 caracteres>"`
5. El `Dockerfile` ejecuta `prisma migrate deploy && node server.js` y expone el chequeo automático en `/api/health`.
6. Para cargar las **1.993 especies** la primera vez en el volumen persistente, ejecutar desde la consola/shell del servicio:
   ```sh
   npx tsx prisma/seed.ts
   ```

### Opción B — Vercel + Base Remota (PostgreSQL en Neon/Supabase o libSQL/Turso)
La arquitectura de Vercel es **serverless** (sistema de archivos efímero de solo lectura), por lo que **no persiste un archivo `dev.db` local de SQLite**. Para desplegar en Vercel:
1. Crear una base PostgreSQL gratuita en **Neon** o **Supabase** (o SQLite distribuido en **Turso**).
2. En `SmartLeaf-v2/prisma/schema.prisma`, cambiar el bloque `datasource db` a:
   ```prisma
   datasource db {
     provider = "postgresql"
     url      = env("DATABASE_URL")
   }
   ```
3. Regenerar migraciones limpias para PostgreSQL (`npx prisma migrate dev --name init_pg`) y correr `npm run db:seed` apuntando al `DATABASE_URL` de Neon/Supabase.
4. En Vercel, configurar **Root Directory = `SmartLeaf-v2`** y agregar `DATABASE_URL` y `AUTH_SECRET`.

### Opción C — VPS / Servidor Propio con Docker
Para pruebas locales de producción o despliegue en un servidor propio (Linux / Dokku / Coolify / Traefik / Caddy):
```bash
cd SmartLeaf-v2
docker build -t smartleaf-v2 .
docker run -d \
  --name smartleaf \
  -p 3000:3000 \
  -v smartleaf_data:/app/data \
  -e NODE_ENV=production \
  -e DATABASE_URL="file:/app/data/smartleaf.db" \
  -e AUTH_SECRET="$(openssl rand -base64 32)" \
  smartleaf-v2

# Carga inicial del catálogo (1.993 especies) dentro del volumen persistente
docker exec smartleaf tsx prisma/seed.ts
```
*(En un VPS real, colocar siempre **Caddy** o **Nginx + Certbot** delante del puerto `3000` para servir sobre HTTPS, requisito indispensable porque la cookie `smartleaf_session` se emite con el atributo `Secure` cuando `NODE_ENV=production`.)*

---

## 3. Verificación Post-Despliegue (`/api/health` y Cabeceras HTTP)

El proyecto expone un endpoint dedicado en [src/app/api/health/route.ts](file:///c:/Users/julia/OneDrive/Escritorio/Proyectos/Smartleaf/SmartLeaf-v2/src/app/api/health/route.ts) configurado con `force-dynamic`:
- **Respuesta esperada (HTTP `200`):**
  ```json
  {
    "status": "ok",
    "database": "connected",
    "speciesCount": 1993,
    "version": "2.1.0",
    "timestamp": "2026-12-10T..."
  }
  ```
- Si la base de datos no está accesible, devuelve **HTTP `503`** (`status: "error", database: "disconnected"`).

---

## 4. Checklist de Seguridad y Operación (Sommerville)

1. **Secreto JWT obligatorio en producción:** En [src/server/security/token.ts](file:///c:/Users/julia/OneDrive/Escritorio/Proyectos/Smartleaf/SmartLeaf-v2/src/server/security/token.ts), si `NODE_ENV=production` y `AUTH_SECRET` falta o mide menos de 16 caracteres, la aplicación lanza un error explícito evitando usar claves de desarrollo por defecto.
2. **Cookies seguras:** `smartleaf_session` utiliza `httpOnly: true`, `sameSite: "lax"` y `secure: process.env.NODE_ENV === "production"` (requiere HTTPS en producción).
3. **Cabeceras de endurecimiento HTTP:** Configuradas globalmente en [next.config.ts](file:///c:/Users/julia/OneDrive/Escritorio/Proyectos/Smartleaf/SmartLeaf-v2/next.config.ts):
   - `X-Content-Type-Options: nosniff`
   - `X-Frame-Options: DENY`
   - `Referrer-Policy: strict-origin-when-cross-origin`
   - `Permissions-Policy: camera=(self), microphone=(), geolocation=()`
   - `poweredByHeader: false` (oculta `X-Powered-By`).
4. **Respaldos de base de datos:** Programar backup periódico del archivo `/app/data/smartleaf.db` (en Opción A/C) o snapshots automáticos del proveedor PostgreSQL (en Opción B).

---

## 5. Configuración de IA sin Costo (`AI_MODE="local"` vs. `"ollama"`)

- **En hosting gratuito o con poca RAM (Render 512 MB / Vercel / Fly.io micro):** dejar **`AI_MODE="local"`**. Plantie usa el motor experto determinista sobre SQLite (`12` reglas + `1.993` especies) y el escáner visual corre íntegramente en el navegador del usuario (`Canvas HSV`), consumiendo **0 créditos y 0 VRAM** en el servidor.
- **En VPS con RAM disponible o PC local:** opcionalmente levantar Ollama con un modelo compacto (`ollama pull qwen2.5:1.5b` o `llama3.2:1b`) y configurar `AI_MODE="ollama"`, `OLLAMA_BASE_URL` y `OLLAMA_MODEL`. Si Ollama no responde, el adaptador degrada automáticamente al motor local sin interrumpir el servicio.
