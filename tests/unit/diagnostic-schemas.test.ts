import { describe, expect, it } from "vitest";
import {
  plantieChatSchema,
  ruleDiagnosisSchema,
  scannerSaveSchema,
} from "@/lib/schemas/diagnostics";

describe("Esquemas Zod — Diagnóstico, Plantie y Escáner", () => {
  it("ruleDiagnosisSchema valida síntoma, sustrato y defaults", () => {
    const ok = ruleDiagnosisSchema.safeParse({
      sintomaClave: "HOJAS_AMARILLAS",
      sustratoEstado: "HUMEDO",
      plantaUsuarioId: "planta_1",
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.actualizarSaludPlanta).toBe(false);
    }

    expect(
      ruleDiagnosisSchema.safeParse({
        sintomaClave: "SINTOMA_INEXISTENTE",
      }).success
    ).toBe(false);
  });

  it("plantieChatSchema recorta espacios y exige entre 2 y 600 caracteres", () => {
    const ok = plantieChatSchema.safeParse({
      mensaje: "  ¿Cada cuánto riego el burrito? ",
    });
    expect(ok.success).toBe(true);
    if (ok.success) {
      expect(ok.data.mensaje).toBe("¿Cada cuánto riego el burrito?");
    }

    expect(plantieChatSchema.safeParse({ mensaje: "a" }).success).toBe(false);
    expect(
      plantieChatSchema.safeParse({ mensaje: "x".repeat(601) }).success
    ).toBe(false);
  });

  it("scannerSaveSchema valida rango de confianza 0..1 y estado de salud", () => {
    const ok = scannerSaveSchema.safeParse({
      especieDetectada: "Burrito",
      confianza: 0.86,
      estadoSalud: "SALUDABLE",
      resumenMetricas: "Follaje 88% verde sano.",
      actualizarSaludPlanta: true,
    });
    expect(ok.success).toBe(true);

    expect(
      scannerSaveSchema.safeParse({
        confianza: 1.5,
        estadoSalud: "SALUDABLE",
        resumenMetricas: "Métrica",
      }).success
    ).toBe(false);
  });
});
