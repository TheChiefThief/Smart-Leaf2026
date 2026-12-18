import { afterEach, describe, expect, it, vi } from "vitest";
import { queryOllamaChat } from "@/server/ai/OllamaAdapter";
import {
  buildLocalPlantieReply,
  detectSymptomFromText,
  type PlantieRule,
  type PlantieSpeciesMatch,
} from "@/server/domain/plantieEngine";

const SAMPLE_RULES: PlantieRule[] = [
  {
    sintomaClave: "HOJAS_AMARILLAS",
    sustratoEstado: "HUMEDO",
    causaProbable: "Exceso de riego o drenaje deficiente en la maceta.",
    accionInmediata: "Suspendé el riego hasta que se seque el sustrato.",
    prevencion: "Tocá la tierra antes de regar.",
  },
];

const SAMPLE_SPECIES: PlantieSpeciesMatch[] = [
  {
    id: "sp_burrito",
    nombreComun: "Burrito",
    nombreCientifico: "Aloysia polystachya",
    categoria: "Aromática",
    esAutoctona: true,
    regionesCompatibles: "NOA,CENTRO,CUYO",
    aptoDepartamento: true,
    solRequerido: "MEDIO",
    frecuenciaRiegoDias: 3,
    luzDetalle: "Media sombra o sol suave de mañana",
    humedadDetalle: "Media",
  },
];

describe("Plantie Engine — Detección de síntomas y respuestas locales", () => {
  it("detectSymptomFromText identifica síntoma y humedad desde lenguaje natural", () => {
    expect(
      detectSymptomFromText("Mi albahaca tiene hojas amarillas y tierra húmeda")
    ).toEqual({
      sintomaClave: "HOJAS_AMARILLAS",
      sustratoEstado: "HUMEDO",
    });

    expect(
      detectSymptomFromText("Veo pulgones y bichitos con la tierra muy seca")
    ).toEqual({
      sintomaClave: "INSECTOS_VISIBLES",
      sustratoEstado: "SECO",
    });
  });

  it("buildLocalPlantieReply responde diagnósticos, fichas de especies y recomendaciones de espacio", () => {
    const baseProfile = {
      nombre: "Julián Ruiz",
      regionClimatica: "NOA",
      ciudad: "San Miguel de Tucumán",
      tipoVivienda: "DEPARTAMENTO_BALCON",
      nivelSol: "MEDIO",
      priorizarAutoctonas: true,
    };

    const diag = buildLocalPlantieReply({
      mensaje: "Tiene hojas amarillas y la tierra está encharcada",
      userProfile: baseProfile,
      userPlants: [],
      rules: SAMPLE_RULES,
      matchedSpecies: [],
      recommendedSpecies: SAMPLE_SPECIES,
    });
    expect(diag.reply).toContain("Exceso de riego");
    expect(diag.suggestedHealth).toBe("ATENCION");

    const speciesReply = buildLocalPlantieReply({
      mensaje: "¿Cómo cuido el Burrito?",
      userProfile: baseProfile,
      userPlants: [],
      rules: SAMPLE_RULES,
      matchedSpecies: SAMPLE_SPECIES,
      recommendedSpecies: SAMPLE_SPECIES,
    });
    expect(speciesReply.reply).toContain("Aloysia polystachya");
    expect(speciesReply.reply).toContain("Autóctona".toLowerCase());

    const spaceReply = buildLocalPlantieReply({
      mensaje: "¿Qué puedo plantar en mi balcón?",
      userProfile: baseProfile,
      userPlants: [],
      rules: SAMPLE_RULES,
      matchedSpecies: [],
      recommendedSpecies: SAMPLE_SPECIES,
    });
    expect(spaceReply.reply).toContain("Burrito");
  });
});

describe("OllamaAdapter — Proveedor LLM local opcional con fallback seguro", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("retorna null inmediatamente cuando AI_MODE es local", async () => {
    process.env.AI_MODE = "local";
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);

    const res = await queryOllamaChat({
      systemPrompt: "Sos Plantie",
      userMessage: "Hola",
    });
    expect(res).toBeNull();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("retorna texto cuando AI_MODE=ollama responde OK y degrada a null ante error", async () => {
    process.env.AI_MODE = "ollama";
    process.env.OLLAMA_MODEL = "qwen2.5:1.5b";

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ message: { content: "Regá cada 3 días al atardecer." } }),
      })
    );

    const ok = await queryOllamaChat({
      systemPrompt: "Sos Plantie",
      userMessage: "¿Cuándo riego?",
    });
    expect(ok).toEqual({
      content: "Regá cada 3 días al atardecer.",
      model: "qwen2.5:1.5b",
    });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("ECONNREFUSED"))
    );
    const failed = await queryOllamaChat({
      systemPrompt: "Sos Plantie",
      userMessage: "¿Cuándo riego?",
    });
    expect(failed).toBeNull();
  });
});
