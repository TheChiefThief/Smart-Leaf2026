import { z } from "zod";
import {
  NIVELES_SOL,
  REGIONES_CLIMATICAS,
  TIPOS_VIVIENDA,
} from "@/server/domain/envTypes";

export const RegisterSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Ingresá un correo electrónico válido."),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "El nombre de usuario debe tener al menos 3 caracteres.")
    .max(24, "El nombre de usuario no puede superar los 24 caracteres.")
    .regex(
      /^[a-z0-9_]+$/,
      "El usuario solo puede contener letras minúsculas, números y guion bajo (_)."
    ),
  password: z
    .string()
    .min(8, "La contraseña debe tener al menos 8 caracteres.")
    .max(72, "La contraseña no puede superar los 72 caracteres."),
  nombre: z
    .string()
    .trim()
    .min(2, "Ingresá tu nombre (mínimo 2 caracteres).")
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
  priorizarAutoctonas: z.boolean().default(true),
});

export const LoginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Ingresá un correo electrónico válido."),
  password: z.string().min(1, "Ingresá tu contraseña."),
});

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
