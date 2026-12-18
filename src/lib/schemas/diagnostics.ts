import { z } from "zod";
import { ESTADOS_SALUD } from "@/lib/schemas/plants";

export const SINTOMAS_CLAVE = [
  "HOJAS_AMARILLAS",
  "PUNTAS_MARRONES",
  "HOJAS_CAIDAS",
  "MANCHAS_BLANCAS",
  "MANCHAS_NEGRAS",
  "INSECTOS_VISIBLES",
  "HOJAS_QUEMADAS",
  "CRECIMIENTO_LENTO",
] as const;

export type SintomaClave = (typeof SINTOMAS_CLAVE)[number];

export const SINTOMA_LABELS: Record<SintomaClave, string> = {
  HOJAS_AMARILLAS: "Hojas amarillas",
  PUNTAS_MARRONES: "Puntas marrones o secas",
  HOJAS_CAIDAS: "Hojas caídas o marchitas",
  MANCHAS_BLANCAS: "Manchas o polvo blanco",
  MANCHAS_NEGRAS: "Manchas negras u oscuras",
  INSECTOS_VISIBLES: "Insectos o plagas visibles",
  HOJAS_QUEMADAS: "Bordes u hojas quemadas",
  CRECIMIENTO_LENTO: "Crecimiento estancado",
};

export const ESTADOS_SUSTRATO = ["HUMEDO", "SECO", "CUALQUIERA"] as const;
export type EstadoSustrato = (typeof ESTADOS_SUSTRATO)[number];

export const SUSTRATO_LABELS: Record<EstadoSustrato, string> = {
  HUMEDO: "Tierra húmeda o encharcada",
  SECO: "Tierra seca",
  CUALQUIERA: "No estoy seguro",
};

export const ruleDiagnosisSchema = z.object({
  plantaUsuarioId: z.string().trim().min(1).optional().nullable(),
  sintomaClave: z.enum(SINTOMAS_CLAVE),
  sustratoEstado: z.enum(ESTADOS_SUSTRATO).default("CUALQUIERA"),
  actualizarSaludPlanta: z.boolean().optional().default(false),
});

export const plantieChatSchema = z.object({
  mensaje: z
    .string()
    .trim()
    .min(2, "Escribí una consulta de al menos 2 caracteres.")
    .max(600, "La consulta no puede superar los 600 caracteres."),
  plantaUsuarioId: z.string().trim().min(1).optional().nullable(),
});

export const scannerSaveSchema = z.object({
  plantaUsuarioId: z.string().trim().min(1).optional().nullable(),
  especieDetectada: z.string().trim().max(120).optional().nullable(),
  confianza: z.number().min(0).max(1),
  estadoSalud: z.enum(ESTADOS_SALUD),
  sintomaSugerido: z.enum(SINTOMAS_CLAVE).optional().nullable(),
  resumenMetricas: z
    .string()
    .trim()
    .min(3, "Falta el resumen del análisis visual.")
    .max(500),
  actualizarSaludPlanta: z.boolean().optional().default(false),
});

export type RuleDiagnosisInput = z.infer<typeof ruleDiagnosisSchema>;
export type PlantieChatInput = z.infer<typeof plantieChatSchema>;
export type ScannerSaveInput = z.infer<typeof scannerSaveSchema>;
