import { prisma } from "@/lib/db";
import type {
  PlantieChatInput,
  RuleDiagnosisInput,
  ScannerSaveInput,
} from "@/lib/schemas/diagnostics";
import { SINTOMA_LABELS } from "@/lib/schemas/diagnostics";
import { queryOllamaChat } from "@/server/ai/OllamaAdapter";
import {
  buildLocalPlantieReply,
  findBestMatchingRule,
  type PlantieSpeciesMatch,
} from "@/server/domain/plantieEngine";
import { CatalogService } from "@/server/services/CatalogService";
import { ServiceError } from "@/server/services/ServiceError";

const catalogService = new CatalogService();

const STOPWORDS = new Set([
  "como",
  "cuido",
  "cuidar",
  "para",
  "tiene",
  "tienen",
  "planta",
  "plantas",
  "hoja",
  "hojas",
  "tierra",
  "sustrato",
  "riego",
  "regar",
  "puedo",
  "donde",
  "cuando",
  "sobre",
  "esta",
  "este",
  "estoy",
  "hola",
  "plantie",
]);

function extractSearchKeywords(text: string): string[] {
  const words = text
    .toLowerCase()
    .replace(/[¿?¡!.,;:()"]/g, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 4 && !STOPWORDS.has(w));
  return Array.from(new Set(words)).slice(0, 4);
}

export class DiagnosticService {
  async listRules() {
    return prisma.reglaDiagnostico.findMany({
      orderBy: [{ sintomaClave: "asc" }, { sustratoEstado: "asc" }],
    });
  }

  async getRecentAnalyses(userId: string, limit = 15) {
    return prisma.analisisDiagnostico.findMany({
      where: { usuarioId: userId },
      include: {
        plantaUsuario: {
          select: { id: true, apodo: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  }

  async diagnoseByRules(userId: string, input: RuleDiagnosisInput) {
    if (input.plantaUsuarioId) {
      await this.ensurePlantOwnership(userId, input.plantaUsuarioId);
    }

    const rules = await this.listRules();
    const matched = findBestMatchingRule(
      rules,
      input.sintomaClave,
      input.sustratoEstado
    );

    if (!matched) {
      throw new ServiceError(
        "No encontramos una regla cargada para esa combinación de síntoma.",
        404
      );
    }

    const severityHealth =
      input.sintomaClave === "MANCHAS_NEGRAS" ||
      input.sintomaClave === "INSECTOS_VISIBLES"
        ? "ENFERMA"
        : "ATENCION";

    const resultText = `${matched.causaProbable} Acción: ${matched.accionInmediata} Prevención: ${matched.prevencion}`;

    const analysis = await prisma.$transaction(async (tx) => {
      const created = await tx.analisisDiagnostico.create({
        data: {
          usuarioId: userId,
          plantaUsuarioId: input.plantaUsuarioId || null,
          origenMotor: "REGLAS_LOCALES",
          confianza: 0.9,
          estadoSalud: severityHealth,
          mensajeUsuario: SINTOMA_LABELS[input.sintomaClave],
          resultadoDiagnostico: resultText,
        },
        include: {
          plantaUsuario: { select: { id: true, apodo: true } },
        },
      });

      if (input.actualizarSaludPlanta && input.plantaUsuarioId) {
        await tx.plantaUsuario.update({
          where: { id: input.plantaUsuarioId },
          data: { estadoSalud: severityHealth },
        });
      }

      return created;
    });

    return {
      rule: matched,
      suggestedHealth: severityHealth,
      analysis,
    };
  }

  async chatWithPlantie(userId: string, input: PlantieChatInput) {
    if (input.plantaUsuarioId) {
      await this.ensurePlantOwnership(userId, input.plantaUsuarioId);
    }

    const keywords = extractSearchKeywords(input.mensaje);

    const [userProfile, userPlants, rules, keywordSpecies] = await Promise.all([
      prisma.usuario.findUnique({
        where: { id: userId },
        select: {
          nombre: true,
          regionClimatica: true,
          ciudad: true,
          tipoVivienda: true,
          nivelSol: true,
          priorizarAutoctonas: true,
        },
      }),
      prisma.plantaUsuario.findMany({
        where: { usuarioId: userId },
        include: { especie: true },
        orderBy: { proximoRiego: "asc" },
      }),
      this.listRules(),
      keywords.length > 0
        ? prisma.especie.findMany({
            where: {
              OR: keywords.flatMap((kw) => [
                { nombreComun: { contains: kw } },
                { nombreCientifico: { contains: kw } },
              ]),
            },
            take: 5,
          })
        : Promise.resolve([]),
    ]);

    if (!userProfile) {
      throw new ServiceError("Usuario no encontrado.", 404);
    }

    const recommended = await catalogService.searchSpecies({
      soloCompatibles: true,
      page: 1,
      pageSize: 5,
      userProfile,
    });

    const selectedPlantRecord = input.plantaUsuarioId
      ? userPlants.find((p) => p.id === input.plantaUsuarioId) ?? null
      : null;

    const matchedSpecies: PlantieSpeciesMatch[] = keywordSpecies.map((s) => ({
      id: s.id,
      nombreComun: s.nombreComun,
      nombreCientifico: s.nombreCientifico,
      categoria: s.categoria,
      esAutoctona: s.esAutoctona,
      regionesCompatibles: s.regionesCompatibles,
      aptoDepartamento: s.aptoDepartamento,
      solRequerido: s.solRequerido,
      frecuenciaRiegoDias: s.frecuenciaRiegoDias,
      luzDetalle: s.luzDetalle,
      humedadDetalle: s.humedadDetalle,
    }));

    if (
      selectedPlantRecord?.especie &&
      !matchedSpecies.some((s) => s.id === selectedPlantRecord.especie!.id)
    ) {
      const sp = selectedPlantRecord.especie;
      matchedSpecies.push({
        id: sp.id,
        nombreComun: sp.nombreComun,
        nombreCientifico: sp.nombreCientifico,
        categoria: sp.categoria,
        esAutoctona: sp.esAutoctona,
        regionesCompatibles: sp.regionesCompatibles,
        aptoDepartamento: sp.aptoDepartamento,
        solRequerido: sp.solRequerido,
        frecuenciaRiegoDias: sp.frecuenciaRiegoDias,
        luzDetalle: sp.luzDetalle,
        humedadDetalle: sp.humedadDetalle,
      });
    }

    const localResult = buildLocalPlantieReply({
      mensaje: input.mensaje,
      userProfile,
      userPlants: userPlants.map((p) => ({
        id: p.id,
        apodo: p.apodo,
        ubicacion: p.ubicacion,
        frecuenciaRiegoDias: p.frecuenciaRiegoDias,
        proximoRiego: p.proximoRiego,
        estadoSalud: p.estadoSalud,
        especieNombre: p.especie?.nombreComun ?? null,
      })),
      selectedPlant: selectedPlantRecord
        ? {
            id: selectedPlantRecord.id,
            apodo: selectedPlantRecord.apodo,
            ubicacion: selectedPlantRecord.ubicacion,
            frecuenciaRiegoDias: selectedPlantRecord.frecuenciaRiegoDias,
            proximoRiego: selectedPlantRecord.proximoRiego,
            estadoSalud: selectedPlantRecord.estadoSalud,
            especieNombre: selectedPlantRecord.especie?.nombreComun ?? null,
          }
        : null,
      rules,
      matchedSpecies,
      recommendedSpecies: recommended.items,
    });

    const systemPrompt = [
      "Sos Plantie, asistente breve de huerta urbana de Smart-Leaf en español argentino.",
      `Usuario en ${userProfile.ciudad} (${userProfile.regionClimatica}), vivienda ${userProfile.tipoVivienda}, sol ${userProfile.nivelSol}.`,
      `Base verificada del catálogo: ${localResult.reply}`,
      "Respondé en máximo 5 líneas claras basándote solo en esos datos reales.",
    ].join("\n");

    const ollamaRes = await queryOllamaChat({
      systemPrompt,
      userMessage: input.mensaje,
      timeoutMs: 8000,
    });

    const origenMotor = ollamaRes ? "OLLAMA_LOCAL" : "MOTOR_LOCAL_EXPERTO";
    const modelUsed = ollamaRes ? ollamaRes.model : "smartleaf-local-rules-v1";
    const finalReply = ollamaRes ? ollamaRes.content : localResult.reply;

    const analysis = await prisma.analisisDiagnostico.create({
      data: {
        usuarioId: userId,
        plantaUsuarioId: input.plantaUsuarioId || null,
        origenMotor,
        especieDetectada: localResult.matchedSpecies?.nombreComun ?? null,
        estadoSalud: localResult.suggestedHealth ?? null,
        mensajeUsuario: input.mensaje,
        resultadoDiagnostico: finalReply,
      },
      include: {
        plantaUsuario: { select: { id: true, apodo: true } },
      },
    });

    return {
      reply: finalReply,
      origenMotor,
      modelUsed,
      matchedSpecies: localResult.matchedSpecies,
      analysis,
    };
  }

  async saveScannerAnalysis(userId: string, input: ScannerSaveInput) {
    if (input.plantaUsuarioId) {
      await this.ensurePlantOwnership(userId, input.plantaUsuarioId);
    }

    const analysis = await prisma.$transaction(async (tx) => {
      const created = await tx.analisisDiagnostico.create({
        data: {
          usuarioId: userId,
          plantaUsuarioId: input.plantaUsuarioId || null,
          origenMotor: "VISION_LOCAL_CANVAS",
          especieDetectada: input.especieDetectada || null,
          confianza: input.confianza,
          estadoSalud: input.estadoSalud,
          mensajeUsuario: input.sintomaSugerido
            ? `Escáner visual (${SINTOMA_LABELS[input.sintomaSugerido]})`
            : "Escáner visual en navegador",
          resultadoDiagnostico: input.resumenMetricas,
        },
        include: {
          plantaUsuario: { select: { id: true, apodo: true } },
        },
      });

      if (input.actualizarSaludPlanta && input.plantaUsuarioId) {
        await tx.plantaUsuario.update({
          where: { id: input.plantaUsuarioId },
          data: { estadoSalud: input.estadoSalud },
        });
      }

      return created;
    });

    return { analysis };
  }

  private async ensurePlantOwnership(userId: string, plantId: string) {
    const plant = await prisma.plantaUsuario.findUnique({
      where: { id: plantId },
      select: { id: true, usuarioId: true },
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
