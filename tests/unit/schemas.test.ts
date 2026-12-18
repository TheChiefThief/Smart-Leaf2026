import { describe, expect, it } from "vitest";
import { LoginSchema, RegisterSchema } from "@/lib/schemas/auth";
import { EnvProfileSchema } from "@/lib/schemas/profile";

describe("Esquemas Zod — Autenticación y Perfil de Entorno", () => {
  it("valida un registro completo con perfil climático y vivienda", () => {
    const result = RegisterSchema.safeParse({
      email: "  Ana@Example.com ",
      username: "Ana_Tuc",
      password: "Password123",
      nombre: "Ana Gómez",
      regionClimatica: "NOA",
      ciudad: "San Miguel de Tucumán",
      tipoVivienda: "DEPARTAMENTO_BALCON",
      nivelSol: "MEDIO",
      priorizarAutoctonas: true,
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe("ana@example.com");
      expect(result.data.username).toBe("ana_tuc");
    }
  });

  it("rechaza contraseña corta, email inválido y username con espacios", () => {
    const result = RegisterSchema.safeParse({
      email: "no-es-email",
      username: "ana gomez!",
      password: "123",
      nombre: "A",
      regionClimatica: "Marte",
      tipoVivienda: "CASA_PATIO",
      nivelSol: "ALTO",
      priorizarAutoctonas: false,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const fields = Object.keys(result.error.flatten().fieldErrors);
      expect(fields).toEqual(
        expect.arrayContaining(["email", "username", "password", "nombre", "regionClimatica"])
      );
    }
  });

  it("valida credenciales de login y rechaza campos vacíos", () => {
    expect(
      LoginSchema.safeParse({ email: "demo@smartleaf.app", password: "SmartLeaf123!" }).success
    ).toBe(true);
    expect(LoginSchema.safeParse({ email: "mal", password: "" }).success).toBe(false);
  });

  it("valida actualización de perfil de entorno", () => {
    const ok = EnvProfileSchema.safeParse({
      nombre: "Julián Ruiz",
      regionClimatica: "CENTRO",
      ciudad: "Córdoba",
      tipoVivienda: "CASA_PATIO",
      nivelSol: "ALTO",
      priorizarAutoctonas: true,
      huertaVisibleAmigos: false,
    });
    expect(ok.success).toBe(true);

    const bad = EnvProfileSchema.safeParse({
      nombre: "Julián Ruiz",
      regionClimatica: "NOA",
      ciudad: "",
      tipoVivienda: "OTRA",
      nivelSol: "ALTO",
      priorizarAutoctonas: true,
      huertaVisibleAmigos: true,
    });
    expect(bad.success).toBe(false);
  });
});
