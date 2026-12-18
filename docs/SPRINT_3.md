# Sprint 3 — Plantie Local (Motor Experto + Ollama Opcional) y Escáner Visual HSV

> **Estado:** Completado (verificado)  
> **Meta del Sprint:** Implementar el asistente agronómico **Plantie** (`/plantie`) y el **Escáner Visual Foliar** (`/escanear`) con **costo operativo cero y sin dependencia obligatoria de APIs externas pagas**, combinando un motor experto determinista sobre SQLite, un adaptador opcional para modelos locales livianos vía **Ollama**, y análisis cromático RGB→HSV ejecutado 100% en el navegador.

---

## 1. Memorándum Técnico: IA Local de Costo Cero vs. APIs Pagas en la Nube

- **Asunto:** Estrategia de inteligencia y diagnóstico de plantas sin consumo de cuota externa ni API keys comerciales.
- **Factores:**
  1. Dependencia cero de proveedores pagos en la nube durante la defensa académica o en producción con presupuesto acotado.
  2. Funcionamiento offline y privacidad total de las fotografías del usuario (las imágenes de hojas no abandonan el dispositivo).
  3. Posibilidad de habilitar lenguaje generativo natural cuando el servidor/PC dispone de **Ollama** con un modelo liviano (`qwen2.5:1.5b` o `llama3.2:1b`), manteniendo degradación automática ante timeout o servicio apagado.
- **Solución adoptada (`PlantieBrain` + `localLeafAnalyzer`):**
  - **Nivel 1 (Por defecto — `AI_MODE="local"`):** Motor experto determinista ([plantieEngine.ts](file:///c:/Users/julia/OneDrive/Escritorio/Proyectos/Smartleaf/SmartLeaf-v2/src/server/domain/plantieEngine.ts)) conectado a **12 reglas agronómicas** (`ReglaDiagnostico`), **1.993 especies** (`Especie`) y la huerta real del usuario. Consume menos de 5 ms y 0 MB de VRAM.
  - **Nivel 2 (Opcional — `AI_MODE="ollama"`):** Adaptador HTTP ([OllamaAdapter.ts](file:///c:/Users/julia/OneDrive/Escritorio/Proyectos/Smartleaf/SmartLeaf-v2/src/server/ai/OllamaAdapter.ts)) que consulta `/api/chat` con contexto real verificado de SQLite como grounding; si Ollama no responde en 8 s o está apagado, cae silenciosamente al Nivel 1.
  - **Visión Foliar Local:** Procesamiento en `<canvas>` mediante espacio de color **HSV** ([localLeafAnalyzer.ts](file:///c:/Users/julia/OneDrive/Escritorio/Proyectos/Smartleaf/SmartLeaf-v2/src/lib/vision/localLeafAnalyzer.ts)) para detectar porcentaje de follaje sano, clorosis amarilla, necrosis marrón y manchas blanquecinas sin enviar imágenes fuera del navegador.
- **Alternativa descartada:** Dependencia obligatoria de APIs comerciales externas (costo por token, rotación de credenciales, riesgo de límite de tasa en demos).

---

## 2. Arquitectura del Flujo Híbrido (Diagrama Mermaid)

```mermaid
flowchart TD
  User["Usuario Web / Móvil"] -->|"/plantie (Chat o Reglas)"| API["POST /api/plantie/chat o /api/diagnostics"]
  User -->|"/escanear (Cámara / Canvas HSV)"| Vision["localLeafAnalyzer.ts (100% Navegador)"]
  Vision -->|"Métricas + especie asociada"| ScanAPI["POST /api/scanner"]
  API --> DS["DiagnosticService.ts"]
  ScanAPI --> DS
  DS -->|"Consulta contexto real"| DB["SQLite (Usuario, PlantaUsuario, 12 Reglas, 1.993 Especies)"]
  DS -->|"AI_MODE == ollama"| Ollama["OllamaAdapter (http://127.0.0.1:11434)"]
  Ollama -->|"OK"| Save["INSERT AnalisisDiagnostico"]
  Ollama -->|"Timeout / Offline / AI_MODE == local"| LocalEngine["plantieEngine.ts (Motor Experto Local)"]
  LocalEngine --> Save
```

---

## 3. Módulos Implementados (AS-IS)

### A. Base Agronómica Ampliada (`12` Reglas en `prisma/seed.ts`)
Se duplicó la base de conocimiento determinista cubriendo las combinaciones principales de **síntoma × humedad del sustrato**:
- `HOJAS_AMARILLAS` (`HUMEDO`, `SECO`)
- `PUNTAS_MARRONES` (`SECO`, `HUMEDO`)
- `HOJAS_CAIDAS` (`SECO`, `HUMEDO`)
- `MANCHAS_BLANCAS` (`HUMEDO`)
- `MANCHAS_NEGRAS` (`HUMEDO`)
- `INSECTOS_VISIBLES` (`CUALQUIERA`, `SECO`)
- `HOJAS_QUEMADAS` (`CUALQUIERA`)
- `CRECIMIENTO_LENTO` (`SECO`)

### B. Asistente Plantie (`/plantie`)
- **Diagnóstico guiado por reglas (`POST /api/diagnostics`):** Selecciona planta opcional, síntoma observado y estado del sustrato; opcionalmente actualiza `estadoSalud` en `PlantaUsuario` dentro de una transacción atómica y persiste `AnalisisDiagnostico` (`origenMotor = "REGLAS_LOCALES"`).
- **Chat contextual (`POST /api/plantie/chat`):** Detecta síntomas en lenguaje natural (`detectSymptomFromText`), cruza especies mencionadas contra las **1.993 especies** del catálogo y responde con recomendaciones personalizadas para el clima/vivienda o el estado de riego de Mi Huerta (`MOTOR_LOCAL_EXPERTO` o `OLLAMA_LOCAL`).

### C. Escáner Visual Local (`/escanear`)
- **Algoritmo RGB → HSV:** Muestrea hasta `25.000` píxeles en `<canvas>` y clasifica:
  - Verde sano (`H: 65..165°`, `S >= 0.20`, `V >= 0.18`)
  - Clorosis amarilla (`H: 36..65°`, `S >= 0.25`, `V >= 0.35`)
  - Necrosis/sequedad marrón (`H: 10..36°`, `S >= 0.20`, `V: 0.12..0.65`)
  - Manchas blanquecinas sobre vegetación (`S <= 0.14`, `V >= 0.85` con vegetación presente)
- **Muestra demo integrada:** Botón *"Probar con muestra demo"* que dibuja una hoja sintética en Canvas para validar el módulo en computadoras sin cámara web.
- **Persistencia (`POST /api/scanner`):** Guarda métricas, confianza y especie asociada como `VISION_LOCAL_CANVAS`, con opción de actualizar el estado de salud de una planta registrada.

---

## 4. Contratos de Operación (Larman)

### Contrato: `DiagnosticService.diagnoseByRules(userId, input)`
- **Referencias cruzadas:** `/plantie` (pestaña Diagnóstico guiado), `POST /api/diagnostics`.
- **Precondiciones:** Sesión válida; si `plantaUsuarioId` viene informado, la planta pertenece a `userId`.
- **Postcondiciones (declarativas):**
  - Se creó una instancia `a` de `AnalisisDiagnostico` con `origenMotor = "REGLAS_LOCALES"`.
  - Si `actualizarSaludPlanta === true` y existe `plantaUsuarioId`, se modificó `PlantaUsuario.estadoSalud` al nivel calculado (`ATENCION` o `ENFERMA`).

### Contrato: `DiagnosticService.chatWithPlantie(userId, input)`
- **Referencias cruzadas:** `/plantie` (pestaña Chat), `POST /api/plantie/chat`.
- **Precondiciones:** `input.mensaje` validado con `plantieChatSchema` (2..600 caracteres).
- **Postcondiciones (declarativas):**
  - Se resolvió respuesta usando `OllamaAdapter` (si `AI_MODE === "ollama"` y responde válido) o `buildLocalPlantieReply` (fallback o modo `"local"`).
  - Se registró el intercambio en `AnalisisDiagnostico` con `origenMotor` igual a `"OLLAMA_LOCAL"` o `"MOTOR_LOCAL_EXPERTO"`.

---

## 5. Cómo Activar Ollama Liviano Opcionalmente

Por defecto (`AI_MODE="local"`), la aplicación **no requiere instalar nada adicional**. Si deseás usar generación conversacional local con un modelo liviano:

```powershell
# 1. Instalar Ollama en tu equipo y descargar un modelo compacto (~1 GB)
ollama pull qwen2.5:1.5b

# 2. Configurar en SmartLeaf-v2/.env
AI_MODE="ollama"
OLLAMA_BASE_URL="http://127.0.0.1:11434"
OLLAMA_MODEL="qwen2.5:1.5b"
```

Si Ollama está apagado o en un servidor sin GPU, **Smart-Leaf continúa funcionando sin errores** usando el motor experto local.

---

## 6. Pruebas Nuevas Agregadas en el Sprint 3

| Archivo | Tipo | Casos | Alcance verificado |
| :--- | :--- | :---: | :--- |
| `tests/unit/diagnostic-schemas.test.ts` | Unitaria | 3 | Validación Zod de `ruleDiagnosisSchema`, `plantieChatSchema` y `scannerSaveSchema`. |
| `tests/unit/local-vision.test.ts` | Unitaria | 5 | Conversión `rgbToHsv` y detección HSV de hoja sana, amarilla, marrón, manchas blancas y encuadre sin vegetación. |
| `tests/unit/plantie-engine.test.ts` | Unitaria | 4 | Detección de síntomas en español, armado de respuestas locales y comportamiento/fallback de `OllamaAdapter` con `fetch` mockeado. |
| `tests/integration/plantie-scanner.test.ts` | Integración | 3 | Flujo completo contra SQLite: 12 reglas, actualización de salud, chat Plantie local, escaneo visual y aislamiento entre usuarios. |
