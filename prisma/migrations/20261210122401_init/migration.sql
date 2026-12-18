-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "regionClimatica" TEXT NOT NULL DEFAULT 'NOA',
    "ciudad" TEXT NOT NULL DEFAULT 'San Miguel de Tucumán',
    "tipoVivienda" TEXT NOT NULL DEFAULT 'DEPARTAMENTO_BALCON',
    "nivelSol" TEXT NOT NULL DEFAULT 'MEDIO',
    "priorizarAutoctonas" BOOLEAN NOT NULL DEFAULT true,
    "huertaVisibleAmigos" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "Especie" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nombreComun" TEXT NOT NULL,
    "nombreCientifico" TEXT NOT NULL,
    "categoria" TEXT NOT NULL,
    "esAutoctona" BOOLEAN NOT NULL DEFAULT false,
    "regionesCompatibles" TEXT NOT NULL,
    "aptoDepartamento" BOOLEAN NOT NULL DEFAULT true,
    "aptoCasa" BOOLEAN NOT NULL DEFAULT true,
    "solRequerido" TEXT NOT NULL,
    "climaIdeal" TEXT NOT NULL,
    "temporadasSiembra" TEXT NOT NULL,
    "frecuenciaRiegoDias" INTEGER NOT NULL,
    "luzDetalle" TEXT NOT NULL,
    "humedadDetalle" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "imagenUrl" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "PlantaUsuario" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "usuarioId" TEXT NOT NULL,
    "especieId" TEXT,
    "apodo" TEXT NOT NULL,
    "ubicacion" TEXT NOT NULL DEFAULT 'Balcón',
    "fechaPlantacion" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "frecuenciaRiegoDias" INTEGER NOT NULL,
    "ultimoRiego" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "proximoRiego" DATETIME NOT NULL,
    "estadoSalud" TEXT NOT NULL DEFAULT 'SALUDABLE',
    "imagenUrl" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "PlantaUsuario_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "PlantaUsuario_especieId_fkey" FOREIGN KEY ("especieId") REFERENCES "Especie" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "EventoCuidado" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "plantaUsuarioId" TEXT NOT NULL,
    "tipo" TEXT NOT NULL,
    "fecha" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notas" TEXT,
    CONSTRAINT "EventoCuidado_plantaUsuarioId_fkey" FOREIGN KEY ("plantaUsuarioId") REFERENCES "PlantaUsuario" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ReglaDiagnostico" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "especieId" TEXT,
    "sintomaClave" TEXT NOT NULL,
    "sustratoEstado" TEXT NOT NULL,
    "causaProbable" TEXT NOT NULL,
    "accionInmediata" TEXT NOT NULL,
    "prevencion" TEXT NOT NULL,
    CONSTRAINT "ReglaDiagnostico_especieId_fkey" FOREIGN KEY ("especieId") REFERENCES "Especie" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "AnalisisDiagnostico" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "usuarioId" TEXT NOT NULL,
    "plantaUsuarioId" TEXT,
    "origenMotor" TEXT NOT NULL,
    "especieDetectada" TEXT,
    "confianza" REAL,
    "estadoSalud" TEXT,
    "mensajeUsuario" TEXT,
    "resultadoDiagnostico" TEXT NOT NULL,
    "geminiInteractionId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AnalisisDiagnostico_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "AnalisisDiagnostico_plantaUsuarioId_fkey" FOREIGN KEY ("plantaUsuarioId") REFERENCES "PlantaUsuario" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Amistad" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "solicitanteId" TEXT NOT NULL,
    "destinatarioId" TEXT NOT NULL,
    "estado" TEXT NOT NULL DEFAULT 'PENDIENTE',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Amistad_solicitanteId_fkey" FOREIGN KEY ("solicitanteId") REFERENCES "Usuario" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Amistad_destinatarioId_fkey" FOREIGN KEY ("destinatarioId") REFERENCES "Usuario" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_username_key" ON "Usuario"("username");

-- CreateIndex
CREATE UNIQUE INDEX "Especie_nombreCientifico_key" ON "Especie"("nombreCientifico");

-- CreateIndex
CREATE UNIQUE INDEX "Amistad_solicitanteId_destinatarioId_key" ON "Amistad"("solicitanteId", "destinatarioId");
