import { describe, expect, it } from "vitest";
import {
  createCareEventSchema,
  createPlantSchema,
  updatePlantSchema,
} from "@/lib/schemas/plants";
import { friendRequestSchema, respondFriendSchema } from "@/lib/schemas/friends";

describe("Esquemas Zod — Plantas y Cuidados", () => {
  it("createPlantSchema valida, convierte frecuencia y aplica estadoSalud por defecto", () => {
    const parsed = createPlantSchema.safeParse({
      especieId: null,
      apodo: "  Albahaca balcón  ",
      ubicacion: "  Balcón norte ",
      frecuenciaRiegoDias: "3",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.apodo).toBe("Albahaca balcón");
      expect(parsed.data.ubicacion).toBe("Balcón norte");
      expect(parsed.data.frecuenciaRiegoDias).toBe(3);
      expect(parsed.data.estadoSalud).toBe("SALUDABLE");
    }
  });

  it("createPlantSchema rechaza apodos cortos y frecuencias inválidas", () => {
    expect(
      createPlantSchema.safeParse({
        apodo: "A",
        ubicacion: "Patio",
        frecuenciaRiegoDias: 3,
      }).success
    ).toBe(false);

    expect(
      createPlantSchema.safeParse({
        apodo: "Romero",
        ubicacion: "Patio",
        frecuenciaRiegoDias: 0,
      }).success
    ).toBe(false);

    expect(
      createPlantSchema.safeParse({
        apodo: "Romero",
        ubicacion: "Patio",
        frecuenciaRiegoDias: 61,
      }).success
    ).toBe(false);

    expect(
      createPlantSchema.safeParse({
        apodo: "Romero",
        ubicacion: "Patio",
        frecuenciaRiegoDias: 2.5,
      }).success
    ).toBe(false);
  });

  it("updatePlantSchema admite cambios parciales y rechaza objetos vacíos o estados inválidos", () => {
    expect(updatePlantSchema.safeParse({}).success).toBe(false);
    expect(
      updatePlantSchema.safeParse({ estadoSalud: "DESTRUIDA" }).success
    ).toBe(false);

    const valid = updatePlantSchema.safeParse({ estadoSalud: "ATENCION" });
    expect(valid.success).toBe(true);
  });

  it("createCareEventSchema valida los 5 tipos de evento y límite de notas", () => {
    for (const tipo of [
      "RIEGO",
      "PODA",
      "FERTILIZACION",
      "TRASPLANTE",
      "OBSERVACION",
    ]) {
      expect(createCareEventSchema.safeParse({ tipo }).success).toBe(true);
    }

    expect(
      createCareEventSchema.safeParse({
        tipo: "RIEGO",
        notas: "x".repeat(301),
      }).success
    ).toBe(false);
  });
});

describe("Esquemas Zod — Amigos", () => {
  it("friendRequestSchema normaliza @ y mayúsculas", () => {
    const parsed = friendRequestSchema.safeParse({ username: " @Sofia_Patio " });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.username).toBe("sofia_patio");
    }

    expect(friendRequestSchema.safeParse({ username: "ab" }).success).toBe(false);
  });

  it("respondFriendSchema solo permite ACEPTAR o RECHAZAR", () => {
    expect(respondFriendSchema.safeParse({ action: "ACEPTAR" }).success).toBe(true);
    expect(respondFriendSchema.safeParse({ action: "RECHAZAR" }).success).toBe(true);
    expect(respondFriendSchema.safeParse({ action: "BLOQUEAR" }).success).toBe(false);
  });
});
