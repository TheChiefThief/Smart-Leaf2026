import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/server/security/password";
import { DiagnosticService } from "@/server/services/DiagnosticService";

const diagnosticService = new DiagnosticService();
const suffix = Date.now();
let userId = "";
let otherUserId = "";
let plantId = "";

beforeAll(async () => {
  const [user, other, burrito] = await Promise.all([
    prisma.usuario.create({
      data: {
        email: `test_plantie_${suffix}@smartleaf.app`,
        username: `test_plantie_${suffix}`,
        passwordHash: hashPassword("Test1234!"),
        nombre: "Test Plantie",
        regionClimatica: "NOA",
        ciudad: "San Miguel de Tucumán",
        tipoVivienda: "DEPARTAMENTO_BALCON",
        nivelSol: "MEDIO",
      },
    }),
    prisma.usuario.create({
      data: {
        email: `test_plantie_other_${suffix}@smartleaf.app`,
        username: `test_plantie_other_${suffix}`,
        passwordHash: hashPassword("Test1234!"),
        nombre: "Other User",
      },
    }),
    prisma.especie.findUnique({ where: { nombreCientifico: "Aloysia polystachya" } }),
  ]);

  userId = user.id;
  otherUserId = other.id;

  const plant = await prisma.plantaUsuario.create({
    data: {
      usuarioId: user.id,
      especieId: burrito?.id,
      apodo: "Burrito de prueba",
      ubicacion: "Balcón",
      frecuenciaRiegoDias: 3,
      proximoRiego: new Date(),
      estadoSalud: "SALUDABLE",
    },
  });
  plantId = plant.id;
});

afterAll(async () => {
  await prisma.usuario.deleteMany({
    where: { id: { in: [userId, otherUserId].filter(Boolean) } },
  });
});

describe("DiagnosticService — Plantie local, reglas y escáner visual", () => {
  it("lista 12 reglas, diagnostica por reglas y actualiza estadoSalud de la planta", async () => {
    const rules = await diagnosticService.listRules();
    expect(rules.length).toBeGreaterThanOrEqual(12);

    const res = await diagnosticService.diagnoseByRules(userId, {
      plantaUsuarioId: plantId,
      sintomaClave: "HOJAS_AMARILLAS",
      sustratoEstado: "HUMEDO",
      actualizarSaludPlanta: true,
    });

    expect(res.analysis.origenMotor).toBe("REGLAS_LOCALES");
    expect(res.rule.causaProbable).toContain("Exceso de riego");

    const updatedPlant = await prisma.plantaUsuario.findUniqueOrThrow({
      where: { id: plantId },
    });
    expect(updatedPlant.estadoSalud).toBe("ATENCION");
  });

  it("responde en modo motor local experto citando especies reales del catálogo", async () => {
    const originalMode = process.env.AI_MODE;
    process.env.AI_MODE = "local";

    const res = await diagnosticService.chatWithPlantie(userId, {
      mensaje: "¿Cómo cuido mi Burrito?",
      plantaUsuarioId: plantId,
    });

    process.env.AI_MODE = originalMode;

    expect(res.origenMotor).toBe("MOTOR_LOCAL_EXPERTO");
    expect(res.reply).toContain("Burrito");
    expect(res.analysis.usuarioId).toBe(userId);
  });

  it("guarda análisis del escáner visual local y aísla propiedad de plantas", async () => {
    const saved = await diagnosticService.saveScannerAnalysis(userId, {
      plantaUsuarioId: plantId,
      especieDetectada: "Burrito",
      confianza: 0.89,
      estadoSalud: "SALUDABLE",
      sintomaSugerido: null,
      resumenMetricas: "Follaje 91% verde sano detectado localmente.",
      actualizarSaludPlanta: true,
    });

    expect(saved.analysis.origenMotor).toBe("VISION_LOCAL_CANVAS");
    expect(saved.analysis.confianza).toBe(0.89);

    const restored = await prisma.plantaUsuario.findUniqueOrThrow({
      where: { id: plantId },
    });
    expect(restored.estadoSalud).toBe("SALUDABLE");

    await expect(
      diagnosticService.diagnoseByRules(otherUserId, {
        plantaUsuarioId: plantId,
        sintomaClave: "HOJAS_AMARILLAS",
        sustratoEstado: "SECO",
        actualizarSaludPlanta: false,
      })
    ).rejects.toThrow();
  });
});
