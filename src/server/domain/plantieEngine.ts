import type {
  EstadoSustrato,
  SintomaClave,
} from "@/lib/schemas/diagnostics";
import { SINTOMA_LABELS, SUSTRATO_LABELS } from "@/lib/schemas/diagnostics";
import type { EstadoSalud } from "@/lib/schemas/plants";
import {
  REGION_LABELS,
  SOL_LABELS,
  VIVIENDA_LABELS,
  type NivelSol,
  type RegionClimatica,
  type TipoVivienda,
} from "@/server/domain/envTypes";

export interface PlantieUserProfile {
  nombre: string;
  regionClimatica: string;
  ciudad: string;
  tipoVivienda: string;
  nivelSol: string;
  priorizarAutoctonas: boolean;
}

export interface PlantieUserPlant {
  id: string;
  apodo: string;
  ubicacion: string;
  frecuenciaRiegoDias: number;
  proximoRiego: Date;
  estadoSalud: string;
  especieNombre?: string | null;
}

export interface PlantieRule {
  sintomaClave: string;
  sustratoEstado: string;
  causaProbable: string;
  accionInmediata: string;
  prevencion: string;
}

export interface PlantieSpeciesMatch {
  id: string;
  nombreComun: string;
  nombreCientifico: string;
  categoria: string;
  esAutoctona: boolean;
  regionesCompatibles: string;
  aptoDepartamento: boolean;
  solRequerido: string;
  frecuenciaRiegoDias: number;
  luzDetalle: string;
  humedadDetalle: string;
}

export interface PlantieContext {
  mensaje: string;
  userProfile: PlantieUserProfile;
  userPlants: PlantieUserPlant[];
  selectedPlant?: PlantieUserPlant | null;
  rules: PlantieRule[];
  matchedSpecies: PlantieSpeciesMatch[];
  recommendedSpecies: PlantieSpeciesMatch[];
}

export interface PlantieReplyResult {
  reply: string;
  matchedRule: PlantieRule | null;
  matchedSpecies: PlantieSpeciesMatch | null;
  suggestedHealth: EstadoSalud | null;
}

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function detectSymptomFromText(text: string): {
  sintomaClave: SintomaClave | null;
  sustratoEstado: EstadoSustrato;
} {
  const norm = normalizeText(text);

  let sustratoEstado: EstadoSustrato = "CUALQUIERA";
  if (/humed|encharc|mojad|mucha agua|exceso de agua|exceso de riego/.test(norm)) {
    sustratoEstado = "HUMEDO";
  } else if (/sec[oa]|falta de agua|sed|sin regar/.test(norm)) {
    sustratoEstado = "SECO";
  }

  let sintomaClave: SintomaClave | null = null;
  if (/amarill|clorosis/.test(norm)) {
    sintomaClave = "HOJAS_AMARILLAS";
  } else if (/punta|marron|sec[oa]s|bordes secos/.test(norm)) {
    sintomaClave = "PUNTAS_MARRONES";
  } else if (/caid|marchit|lacia|decaid/.test(norm)) {
    sintomaClave = "HOJAS_CAIDAS";
  } else if (/blanc|oidio|polvo/.test(norm)) {
    sintomaClave = "MANCHAS_BLANCAS";
  } else if (/mancha.*negr|negr.*hoja|hongo negro/.test(norm)) {
    sintomaClave = "MANCHAS_NEGRAS";
  } else if (/bich|insect|pulgon|cochinilla|mosca|aranuela|plaga|hormiga/.test(norm)) {
    sintomaClave = "INSECTOS_VISIBLES";
  } else if (/quemad|sol fuerte/.test(norm)) {
    sintomaClave = "HOJAS_QUEMADAS";
  } else if (/no crece|lento|estancad|chica/.test(norm)) {
    sintomaClave = "CRECIMIENTO_LENTO";
  }

  return { sintomaClave, sustratoEstado };
}

export function findBestMatchingRule(
  rules: PlantieRule[],
  sintomaClave: string,
  sustratoEstado: string
): PlantieRule | null {
  return (
    rules.find(
      (r) => r.sintomaClave === sintomaClave && r.sustratoEstado === sustratoEstado
    ) ??
    rules.find(
      (r) => r.sintomaClave === sintomaClave && r.sustratoEstado === "CUALQUIERA"
    ) ??
    rules.find((r) => r.sintomaClave === sintomaClave) ??
    null
  );
}

export function buildLocalPlantieReply(
  context: PlantieContext
): PlantieReplyResult {
  const norm = normalizeText(context.mensaje);
  const { sintomaClave, sustratoEstado } = detectSymptomFromText(context.mensaje);

  // 1) Si detecta síntoma clínico, priorizar regla agronómica
  if (sintomaClave) {
    const rule = findBestMatchingRule(context.rules, sintomaClave, sustratoEstado);
    if (rule) {
      const targetName = context.selectedPlant
        ? `para "${context.selectedPlant.apodo}"`
        : "para tu consulta";
      const label = SINTOMA_LABELS[sintomaClave];
      const substrateHint =
        sustratoEstado !== "CUALQUIERA"
          ? ` (${SUSTRATO_LABELS[sustratoEstado]})`
          : "";

      const reply = [
        `Diagnóstico ${targetName} — ${label}${substrateHint}:`,
        `• Causa probable: ${rule.causaProbable}`,
        `• Acción inmediata: ${rule.accionInmediata}`,
        `• Prevención: ${rule.prevencion}`,
      ].join("\n");

      return {
        reply,
        matchedRule: rule,
        matchedSpecies: context.matchedSpecies[0] ?? null,
        suggestedHealth:
          sintomaClave === "MANCHAS_NEGRAS" || sintomaClave === "INSECTOS_VISIBLES"
            ? "ENFERMA"
            : "ATENCION",
      };
    }
  }

  // 2) Si menciona una especie concreta del catálogo
  if (context.matchedSpecies.length > 0) {
    const sp = context.matchedSpecies[0];
    const isDept = context.userProfile.tipoVivienda !== "CASA_PATIO";
    const compatSpace = isDept
      ? sp.aptoDepartamento
        ? "Es apta para tu departamento/maceta."
        : "Requiere patio o suelo amplio (no ideal para departamento chico)."
      : "Se adapta muy bien a patio o jardín en casa.";
    const nativeBadge = sp.esAutoctona ? "Especie autóctona de Argentina. " : "";

    const reply = [
      `${sp.nombreComun} (${sp.nombreCientifico}) — ${sp.categoria}:`,
      `${nativeBadge}${compatSpace}`,
      `• Luz: ${sp.luzDetalle}.`,
      `• Riego orientativo: cada ${sp.frecuenciaRiegoDias} días (${sp.humedadDetalle}).`,
      `• Regiones compatibles: ${sp.regionesCompatibles.split(",").join(", ")}.`,
    ].join("\n");

    return {
      reply,
      matchedRule: null,
      matchedSpecies: sp,
      suggestedHealth: null,
    };
  }

  // 3) Si pregunta qué plantar según su clima/vivienda
  if (/plantar|recomenda|espacio|clima|zona|autoctona|nativa|depto|departamento|balcon|patio/.test(norm)) {
    const region =
      REGION_LABELS[context.userProfile.regionClimatica as RegionClimatica] ??
      context.userProfile.regionClimatica;
    const vivienda =
      VIVIENDA_LABELS[context.userProfile.tipoVivienda as TipoVivienda] ??
      context.userProfile.tipoVivienda;
    const sol =
      SOL_LABELS[context.userProfile.nivelSol as NivelSol] ??
      context.userProfile.nivelSol;

    const list = context.recommendedSpecies.slice(0, 4);
    const lines = list.map(
      (sp) =>
        `• ${sp.nombreComun}${sp.esAutoctona ? " (Autóctona)" : ""} — ${sp.categoria}, riego cada ${sp.frecuenciaRiegoDias} d`
    );

    const reply = [
      `Para tu espacio en ${context.userProfile.ciudad} (${region}), ${vivienda} y luz "${sol}", te recomiendo:`,
      ...(lines.length > 0
        ? lines
        : ["• Revisá la pestaña Guía para explorar las especies filtradas."]),
    ].join("\n");

    return {
      reply,
      matchedRule: null,
      matchedSpecies: list[0] ?? null,
      suggestedHealth: null,
    };
  }

  // 4) Si consulta por riego o estado de su huerta
  if (/regar|riego|huerta|hoy|mis plantas|cuantas/.test(norm)) {
    if (context.userPlants.length === 0) {
      return {
        reply:
          "Todavía no tenés plantas cargadas en Mi Huerta. Podés sumar tu primera especie desde la Guía o desde la pestaña Huerta.",
        matchedRule: null,
        matchedSpecies: null,
        suggestedHealth: null,
      };
    }

    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);
    const dueToday = context.userPlants.filter((p) => p.proximoRiego <= endOfToday);
    const summary = context.userPlants
      .slice(0, 4)
      .map(
        (p) =>
          `• ${p.apodo} (${p.ubicacion}): riego cada ${p.frecuenciaRiegoDias} d · estado ${p.estadoSalud.toLowerCase()}`
      );

    const reply = [
      `Tenés ${context.userPlants.length} plantas registradas y ${dueToday.length} para regar hoy:`,
      ...summary,
    ].join("\n");

    return {
      reply,
      matchedRule: null,
      matchedSpecies: null,
      suggestedHealth: null,
    };
  }

  // 5) Respuesta guía por defecto
  const firstName = context.userProfile.nombre.split(" ")[0];
  return {
    reply: [
      `¡Hola ${firstName}! Soy Plantie en modo experto local (sin costo de API externa).`,
      `Podés consultarme cosas como:`,
      `• "Mi planta tiene hojas amarillas y tierra húmeda"`,
      `• "¿Cómo cuido el Burrito o la Albahaca?"`,
      `• "¿Qué puedo plantar en mi espacio?"`,
      `• "¿Qué tengo que regar hoy?"`,
    ].join("\n"),
    matchedRule: null,
    matchedSpecies: null,
    suggestedHealth: null,
  };
}
