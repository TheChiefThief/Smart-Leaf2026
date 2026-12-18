import { z } from "zod";
import {
  NIVELES_SOL,
  REGIONES_CLIMATICAS,
  TIPOS_VIVIENDA,
} from "@/server/domain/envTypes";

export const EnvProfileSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(60, "El nombre es demasiado largo."),
  regionClimatica: z.enum(REGIONES_CLIMATICAS, {
    errorMap: () => ({ message: "Seleccioná una región climática válida." }),
  }),
  ciudad: z
    .string()
    .trim()
    .min(2, "Ingresá tu ciudad o localidad.")
    .max(80, "El nombre de la ciudad es demasiado largo."),
  tipoVivienda: z.enum(TIPOS_VIVIENDA, {
    errorMap: () => ({ message: "Seleccioná un tipo de vivienda válido." }),
  }),
  nivelSol: z.enum(NIVELES_SOL, {
    errorMap: () => ({ message: "Seleccioná un nivel de exposición solar válido." }),
  }),
  priorizarAutoctonas: z.boolean(),
  huertaVisibleAmigos: z.boolean(),
});

export type EnvProfileInput = z.infer<typeof EnvProfileSchema>;
