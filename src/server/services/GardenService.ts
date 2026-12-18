import { prisma } from "@/lib/db";
import type {
  CreateCareEventInput,
  CreatePlantInput,
  UpdatePlantInput,
} from "@/lib/schemas/plants";
import { calculateNextWateringDate } from "@/server/domain/watering";
import { ServiceError } from "@/server/services/ServiceError";

export class GardenService {
  async listUserPlants(userId: string) {
    return prisma.plantaUsuario.findMany({
      where: { usuarioId: userId },
      include: { especie: true },
      orderBy: [{ proximoRiego: "asc" }, { createdAt: "desc" }],
    });
  }

  async getUserPlant(userId: string, plantId: string) {
    const plant = await prisma.plantaUsuario.findUnique({
      where: { id: plantId },
      include: {
        especie: true,
        eventos: {
          orderBy: { fecha: "desc" },
          take: 40,
        },
      },
    });

    if (!plant) {
      throw new ServiceError("Planta no encontrada.", 404);
    }
    if (plant.usuarioId !== userId) {
      throw new ServiceError("No tenés permisos para ver o editar esta planta.", 403);
    }

    return plant;
  }

  async createPlant(userId: string, input: CreatePlantInput) {
    let imagenUrl: string | null = null;
    if (input.especieId) {
      const species = await prisma.especie.findUnique({
        where: { id: input.especieId },
        select: { id: true, imagenUrl: true },
      });
      if (!species) {
        throw new ServiceError("La especie seleccionada no existe en el catálogo.", 404);
      }
      imagenUrl = species.imagenUrl;
    }

    const now = new Date();
    const proximoRiego = calculateNextWateringDate(now, input.frecuenciaRiegoDias);

    return prisma.$transaction(async (tx) => {
      const created = await tx.plantaUsuario.create({
        data: {
          usuarioId: userId,
          especieId: input.especieId || null,
          apodo: input.apodo,
          ubicacion: input.ubicacion,
          frecuenciaRiegoDias: input.frecuenciaRiegoDias,
          ultimoRiego: now,
          proximoRiego,
          estadoSalud: input.estadoSalud ?? "SALUDABLE",
          imagenUrl,
        },
        include: { especie: true },
      });

      await tx.eventoCuidado.create({
        data: {
          plantaUsuarioId: created.id,
          tipo: "OBSERVACION",
          fecha: now,
          notas: "Agregada a Mi Huerta",
        },
      });

      return created;
    });
  }

  async updatePlant(userId: string, plantId: string, input: UpdatePlantInput) {
    const existing = await this.ensureOwnership(userId, plantId);

    const nextFrequency = input.frecuenciaRiegoDias ?? existing.frecuenciaRiegoDias;
    const nextWaterDate =
      input.frecuenciaRiegoDias !== undefined
        ? calculateNextWateringDate(existing.ultimoRiego, nextFrequency)
        : undefined;

    return prisma.plantaUsuario.update({
      where: { id: plantId },
      data: {
        ...(input.apodo !== undefined ? { apodo: input.apodo } : {}),
        ...(input.ubicacion !== undefined ? { ubicacion: input.ubicacion } : {}),
        ...(input.frecuenciaRiegoDias !== undefined
          ? { frecuenciaRiegoDias: input.frecuenciaRiegoDias, proximoRiego: nextWaterDate }
          : {}),
        ...(input.estadoSalud !== undefined ? { estadoSalud: input.estadoSalud } : {}),
      },
      include: { especie: true },
    });
  }

  async deletePlant(userId: string, plantId: string) {
    await this.ensureOwnership(userId, plantId);
    await prisma.plantaUsuario.delete({ where: { id: plantId } });
    return { deletedId: plantId };
  }

  async registerCareEvent(userId: string, plantId: string, input: CreateCareEventInput) {
    const existing = await this.ensureOwnership(userId, plantId);
    const now = new Date();

    return prisma.$transaction(async (tx) => {
      const event = await tx.eventoCuidado.create({
        data: {
          plantaUsuarioId: plantId,
          tipo: input.tipo,
          fecha: now,
          notas: input.notas?.trim() ? input.notas.trim() : null,
        },
      });

      const plant =
        input.tipo === "RIEGO"
          ? await tx.plantaUsuario.update({
              where: { id: plantId },
              data: {
                ultimoRiego: now,
                proximoRiego: calculateNextWateringDate(now, existing.frecuenciaRiegoDias),
              },
              include: { especie: true },
            })
          : await tx.plantaUsuario.findUniqueOrThrow({
              where: { id: plantId },
              include: { especie: true },
            });

      return { event, plant };
    });
  }

  private async ensureOwnership(userId: string, plantId: string) {
    const plant = await prisma.plantaUsuario.findUnique({
      where: { id: plantId },
    });
    if (!plant) {
      throw new ServiceError("Planta no encontrada.", 404);
    }
    if (plant.usuarioId !== userId) {
      throw new ServiceError("No tenés permisos sobre esta planta.", 403);
    }
    return plant;
  }
}
