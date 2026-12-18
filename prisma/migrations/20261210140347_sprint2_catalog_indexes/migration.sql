-- CreateIndex
CREATE INDEX "Amistad_destinatarioId_estado_idx" ON "Amistad"("destinatarioId", "estado");

-- CreateIndex
CREATE INDEX "Especie_esAutoctona_idx" ON "Especie"("esAutoctona");

-- CreateIndex
CREATE INDEX "Especie_categoria_idx" ON "Especie"("categoria");

-- CreateIndex
CREATE INDEX "Especie_solRequerido_idx" ON "Especie"("solRequerido");

-- CreateIndex
CREATE INDEX "Especie_aptoDepartamento_idx" ON "Especie"("aptoDepartamento");

-- CreateIndex
CREATE INDEX "Especie_nombreComun_idx" ON "Especie"("nombreComun");

-- CreateIndex
CREATE INDEX "EventoCuidado_plantaUsuarioId_fecha_idx" ON "EventoCuidado"("plantaUsuarioId", "fecha");

-- CreateIndex
CREATE INDEX "PlantaUsuario_usuarioId_proximoRiego_idx" ON "PlantaUsuario"("usuarioId", "proximoRiego");
