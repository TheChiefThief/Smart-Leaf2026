import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/server/security/password";
import { GardenService } from "@/server/services/GardenService";

const garden = new GardenService();
const suffix = Date.now();
let ownerId = "";
let otherUserId = "";
let burritoSpeciesId = "";

beforeAll(async () => {
  const [owner, other, burrito] = await Promise.all([
    prisma.usuario.create({
      data: {
        email: `test_garden_${suffix}@smartleaf.app`,
        username: `test_garden_${suffix}`,
        passwordHash: hashPassword("Test1234!"),
        nombre: "Test Garden Owner",
      },
    }),
    prisma.usuario.create({
      data: {
        email: `test_garden_other_${suffix}@smartleaf.app`,
        username: `test_garden_other_${suffix}`,
        passwordHash: hashPassword("Test1234!"),
        nombre: "Test Garden Other",
      },
    }),
    prisma.especie.findUnique({ where: { nombreCientifico: "Aloysia polystachya" } }),
  ]);

  ownerId = owner.id;
  otherUserId = other.id;
  burritoSpeciesId = burrito?.id ?? "";
});

afterAll(async () => {
  await prisma.usuario.deleteMany({
    where: { id: { in: [ownerId, otherUserId].filter(Boolean) } },
  });
});

describe("GardenService - CRUD Mi Huerta e historial de cuidados", () => {
  it("crea, lista, actualiza, registra riego, aísla por usuario y elimina una planta", async () => {
    expect(burritoSpeciesId).not.toBe("");

    const created = await garden.createPlant(ownerId, {
      especieId: burritoSpeciesId,
      apodo: "Burrito TDD",
      ubicacion: "Balcón sur",
      frecuenciaRiegoDias: 3,
      estadoSalud: "SALUDABLE",
    });

    expect(created.apodo).toBe("Burrito TDD");
    expect(created.especie?.nombreComun).toBe("Burrito");

    const list = await garden.listUserPlants(ownerId);
    expect(list.some((p) => p.id === created.id)).toBe(true);

    const updated = await garden.updatePlant(ownerId, created.id, {
      apodo: "Burrito Actualizado",
      frecuenciaRiegoDias: 5,
      estadoSalud: "ATENCION",
    });
    expect(updated.apodo).toBe("Burrito Actualizado");
    expect(updated.frecuenciaRiegoDias).toBe(5);
    expect(updated.estadoSalud).toBe("ATENCION");

    const beforeWater = updated.proximoRiego.getTime();
    const care = await garden.registerCareEvent(ownerId, created.id, {
      tipo: "RIEGO",
      notas: "Riego matutino de prueba",
    });
    expect(care.event.tipo).toBe("RIEGO");
    expect(care.plant.proximoRiego.getTime()).toBeGreaterThan(beforeWater - 1000);

    const detail = await garden.getUserPlant(ownerId, created.id);
    expect(detail.eventos.some((e) => e.id === care.event.id)).toBe(true);

    await expect(
      garden.updatePlant(otherUserId, created.id, { apodo: "Hack" })
    ).rejects.toThrow();
    await expect(garden.deletePlant(otherUserId, created.id)).rejects.toThrow();
    await expect(
      garden.registerCareEvent(otherUserId, created.id, { tipo: "PODA" })
    ).rejects.toThrow();

    await garden.deletePlant(ownerId, created.id);
    const afterDelete = await garden.listUserPlants(ownerId);
    expect(afterDelete.some((p) => p.id === created.id)).toBe(false);
  });
});
