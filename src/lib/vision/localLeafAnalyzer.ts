import type { EstadoSalud } from "@/lib/schemas/plants";
import type { SintomaClave } from "@/lib/schemas/diagnostics";

export interface LeafColorMetrics {
  sampledPixels: number;
  vegetationPct: number;
  greenPct: number;
  yellowPct: number;
  brownPct: number;
  whiteSpotPct: number;
}

export interface LocalLeafAnalysis {
  estadoSalud: EstadoSalud;
  sintomaSugerido: SintomaClave | null;
  confianza: number;
  metrics: LeafColorMetrics;
  diagnosticoTexto: string;
  recomendacionInmediata: string;
}

export function rgbToHsv(
  r: number,
  g: number,
  b: number
): { h: number; s: number; v: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;

  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;

  let h = 0;
  if (delta !== 0) {
    if (max === rn) {
      h = 60 * (((gn - bn) / delta) % 6);
    } else if (max === gn) {
      h = 60 * ((bn - rn) / delta + 2);
    } else {
      h = 60 * ((rn - gn) / delta + 4);
    }
  }
  if (h < 0) h += 360;

  const s = max === 0 ? 0 : delta / max;
  const v = max;
  return { h, s, v };
}

function roundPct(count: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((count / total) * 100);
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function analyzeLeafPixels(
  rgba: Uint8ClampedArray | number[],
  width: number,
  height: number
): LocalLeafAnalysis {
  const totalPixels = Math.floor(width * height);
  if (totalPixels <= 0 || rgba.length < 4) {
    return {
      estadoSalud: "ATENCION",
      sintomaSugerido: null,
      confianza: 0.3,
      metrics: {
        sampledPixels: 0,
        vegetationPct: 0,
        greenPct: 0,
        yellowPct: 0,
        brownPct: 0,
        whiteSpotPct: 0,
      },
      diagnosticoTexto:
        "No se recibieron píxeles válidos para analizar. Intentá cargar otra fotografía.",
      recomendacionInmediata:
        "Tomá una foto nítida de una hoja con buena luz natural.",
    };
  }

  const maxSamples = 25000;
  const pixelStep = Math.max(1, Math.floor(totalPixels / maxSamples));

  let sampled = 0;
  let greenCount = 0;
  let yellowCount = 0;
  let brownCount = 0;
  let whiteCount = 0;

  for (let p = 0; p < totalPixels; p += pixelStep) {
    const idx = p * 4;
    if (idx + 3 >= rgba.length) break;
    const alpha = rgba[idx + 3];
    if (alpha < 20) continue;

    sampled++;
    const { h, s, v } = rgbToHsv(rgba[idx], rgba[idx + 1], rgba[idx + 2]);

    if (h >= 65 && h <= 165 && s >= 0.2 && v >= 0.18) {
      greenCount++;
    } else if (h >= 36 && h < 65 && s >= 0.25 && v >= 0.35) {
      yellowCount++;
    } else if (h >= 10 && h < 36 && s >= 0.2 && v >= 0.12 && v <= 0.65) {
      brownCount++;
    } else if (s <= 0.14 && v >= 0.85) {
      whiteCount++;
    }
  }

  const vegCount = greenCount + yellowCount + brownCount;
  const vegetationRatio = sampled > 0 ? vegCount / sampled : 0;
  const whiteRatio = sampled > 0 ? whiteCount / sampled : 0;

  const greenShareOfVeg = vegCount > 0 ? greenCount / vegCount : 0;
  const yellowShareOfVeg = vegCount > 0 ? yellowCount / vegCount : 0;
  const brownShareOfVeg = vegCount > 0 ? brownCount / vegCount : 0;

  const metrics: LeafColorMetrics = {
    sampledPixels: sampled,
    vegetationPct: roundPct(vegCount, sampled),
    greenPct: roundPct(greenCount, Math.max(1, vegCount)),
    yellowPct: roundPct(yellowCount, Math.max(1, vegCount)),
    brownPct: roundPct(brownCount, Math.max(1, vegCount)),
    whiteSpotPct: roundPct(whiteCount, sampled),
  };

  if (vegetationRatio < 0.08) {
    return {
      estadoSalud: "ATENCION",
      sintomaSugerido: null,
      confianza: 0.35,
      metrics,
      diagnosticoTexto:
        `Se detectó muy poca superficie vegetal (${metrics.vegetationPct}%). Acercá la cámara al follaje para mejorar la lectura.`,
      recomendacionInmediata:
        "Enfocá directamente las hojas afectadas evitando fondos de tierra o paredes extensas.",
    };
  }

  if (brownShareOfVeg >= 0.28 || yellowShareOfVeg >= 0.42) {
    const dominantBrown = brownShareOfVeg >= yellowShareOfVeg;
    const sintomaSugerido: SintomaClave = dominantBrown
      ? "PUNTAS_MARRONES"
      : "HOJAS_AMARILLAS";
    const severe = brownShareOfVeg >= 0.35 || yellowShareOfVeg >= 0.55;
    const estadoSalud: EstadoSalud = severe ? "ENFERMA" : "ATENCION";
    const confianza = Number(
      clamp(
        0.68 + Math.max(brownShareOfVeg, yellowShareOfVeg) * 0.25,
        0.68,
        0.92
      ).toFixed(2)
    );

    return {
      estadoSalud,
      sintomaSugerido,
      confianza,
      metrics,
      diagnosticoTexto: dominantBrown
        ? `Follaje con ${metrics.brownPct}% de tonos marrones/secos y ${metrics.greenPct}% verde sano. Posible estrés hídrico o puntas quemadas.`
        : `Follaje con ${metrics.yellowPct}% de clorosis amarilla frente a ${metrics.greenPct}% verde sano. Revisar humedad del sustrato y drenaje.`,
      recomendacionInmediata: dominantBrown
        ? "Tocá el sustrato antes de regar y revisá si recibe sol directo fuerte de tarde."
        : "Comprobá si los primeros 3 cm de tierra están encharcados (exceso de riego) o muy secos.",
    };
  }

  if (whiteRatio >= 0.08 && whiteRatio <= 0.45) {
    return {
      estadoSalud: "ATENCION",
      sintomaSugerido: "MANCHAS_BLANCAS",
      confianza: 0.72,
      metrics,
      diagnosticoTexto:
        `Se detectaron áreas blanquecinas (${metrics.whiteSpotPct}% de la muestra) junto al follaje (${metrics.greenPct}% verde). Revisar posible oídio o cochinilla.`,
      recomendacionInmediata:
        "Mejorá la ventilación, evitá mojar las hojas al regar e inspeccioná el envés foliar.",
    };
  }

  if (yellowShareOfVeg >= 0.18 || brownShareOfVeg >= 0.14) {
    const isYellow = yellowShareOfVeg >= brownShareOfVeg;
    return {
      estadoSalud: "ATENCION",
      sintomaSugerido: isYellow ? "HOJAS_AMARILLAS" : "PUNTAS_MARRONES",
      confianza: 0.76,
      metrics,
      diagnosticoTexto:
        `Follaje mayormente verde (${metrics.greenPct}%) con signos leves de estrés (${metrics.yellowPct}% amarillo, ${metrics.brownPct}% marrón).`,
      recomendacionInmediata:
        "Revisá frecuencia de riego y exposición solar en tu Agenda Hoy.",
    };
  }

  const confianza = Number(
    clamp(0.75 + greenShareOfVeg * 0.18, 0.75, 0.94).toFixed(2)
  );
  return {
    estadoSalud: "SALUDABLE",
    sintomaSugerido: null,
    confianza,
    metrics,
    diagnosticoTexto:
      `Follaje vigoroso: ${metrics.greenPct}% de pigmentación verde sana detectada sobre el área foliar.`,
    recomendacionInmediata:
      "Mantené la frecuencia de riego habitual y controlá periódicamente brotes nuevos.",
  };
}
