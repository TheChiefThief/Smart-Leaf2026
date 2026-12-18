export const REGIONES_CLIMATICAS = [
  "NOA",
  "LITORAL",
  "CENTRO",
  "CUYO",
  "PATAGONIA",
] as const;

export type RegionClimatica = (typeof REGIONES_CLIMATICAS)[number];

export const TIPOS_VIVIENDA = [
  "DEPARTAMENTO_INTERIOR",
  "DEPARTAMENTO_BALCON",
  "CASA_PATIO",
] as const;

export type TipoVivienda = (typeof TIPOS_VIVIENDA)[number];

export const NIVELES_SOL = ["BAJO", "MEDIO", "ALTO"] as const;

export type NivelSol = (typeof NIVELES_SOL)[number];

export const REGION_LABELS: Record<RegionClimatica, string> = {
  NOA: "NOA / Subtropical (Tucumán, Salta, Jujuy)",
  LITORAL: "Litoral / Húmedo (Misiones, Corrientes, Santa Fe)",
  CENTRO: "Centro / Templado (Córdoba, Buenos Aires)",
  CUYO: "Cuyo / Árido (Mendoza, San Juan)",
  PATAGONIA: "Patagonia / Frío (Neuquén, Río Negro, Sur)",
};

export const VIVIENDA_LABELS: Record<TipoVivienda, string> = {
  DEPARTAMENTO_INTERIOR: "Departamento (solo interior)",
  DEPARTAMENTO_BALCON: "Departamento con balcón / terraza",
  CASA_PATIO: "Casa con patio o jardín",
};

export const SOL_LABELS: Record<NivelSol, string> = {
  BAJO: "Sombra / Luz indirecta",
  MEDIO: "Media sombra (2–4 h de sol)",
  ALTO: "Sol directo (+5 h de sol)",
};
