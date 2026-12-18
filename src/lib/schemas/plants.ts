import { z } from "zod";

export const ESTADOS_SALUD = ["SALUDABLE", "ATENCION", "ENFERMA"] as const;
export type EstadoSalud = (typeof ESTADOS_SALUD)[number];

export const TIPOS_EVENTO = [
  "RIEGO",
  "PODA",
  "FERTILIZACION",
  "TRASPLANTE",
  "OBSERVACION",
] as const;
export type TipoEvento = (typeof TIPOS_EVENTO)[number];

export const ESTADO_SALUD_LABELS: Record<EstadoSalud, string> = {
  SALUDABLE: "Saludable",
  ATENCION: "Atención",
  ENFERMA: "Enferma",
};

export const TIPO_EVENTO_LABELS: Record<TipoEvento, string> = {
  RIEGO: "Riego",
  PODA: "Poda",
  FERTILIZACION: "Fertilización",
  TRASPLANTE: "Trasplante",
  OBSERVACION: "Observación",
};

export const createPlantSchema = z.object({
  especieId: z.string().trim().min(1).optional().nullable(),
  apodo: z
    .string()
    .trim()
    .min(2, "El apodo debe tener al menos 2 caracteres.")
    .max(60, "El apodo no puede superar los 60 caracteres."),
  ubicacion: z
    .string()
    .trim()
    .min(2, "La ubicación debe tener al menos 2 caracteres.")
    .max(40, "La ubicación no puede superar los 40 caracteres."),
  frecuenciaRiegoDias: z.coerce
    .number()
    .int("La frecuencia debe ser un número entero de días.")
    .min(1, "La frecuencia mínima es 1 día.")
    .max(60, "La frecuencia máxima es 60 días."),
  estadoSalud: z.enum(ESTADOS_SALUD).optional().default("SALUDABLE"),
});

export const updatePlantSchema = z
  .object({
    apodo: z
      .string()
      .trim()
      .min(2, "El apodo debe tener al menos 2 caracteres.")
      .max(60, "El apodo no puede superar los 60 caracteres.")
      .optional(),
    ubicacion: z
      .string()
      .trim()
      .min(2, "La ubicación debe tener al menos 2 caracteres.")
      .max(40, "La ubicación no puede superar los 40 caracteres.")
      .optional(),
    frecuenciaRiegoDias: z.coerce
      .number()
      .int("La frecuencia debe ser un número entero de días.")
      .min(1, "La frecuencia mínima es 1 día.")
      .max(60, "La frecuencia máxima es 60 días.")
      .optional(),
    estadoSalud: z.enum(ESTADOS_SALUD).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Debés enviar al menos un campo para actualizar.",
  });

export const createCareEventSchema = z.object({
  tipo: z.enum(TIPOS_EVENTO),
  notas: z
    .string()
    .trim()
    .max(300, "Las notas no pueden superar los 300 caracteres.")
    .optional(),
});

export type CreatePlantInput = z.infer<typeof createPlantSchema>;
export type UpdatePlantInput = z.infer<typeof updatePlantSchema>;
export type CreateCareEventInput = z.infer<typeof createCareEventSchema>;
