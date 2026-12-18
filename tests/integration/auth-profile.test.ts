import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { AuthService } from "@/server/services/AuthService";
import { ProfileService } from "@/server/services/ProfileService";

const uniqueSuffix = Date.now().toString();
const testEmail = `test_${uniqueSuffix}@smartleaf.app`;
const testUsername = `user_${uniqueSuffix}`;
let createdUserId: string | null = null;

afterAll(async () => {
  if (createdUserId) {
    await prisma.usuario.deleteMany({ where: { id: createdUserId } });
  }
  await prisma.$disconnect();
});

describe("Integración — AuthService y ProfileService (SQLite)", () => {
  it("registra un usuario con su perfil de entorno y evita exponer passwordHash", async () => {
    const authService = new AuthService();
    const res = await authService.register({
      email: testEmail,
      username: testUsername,
      password: "PasswordSegura123",
      nombre: "Tester Tucumán",
      regionClimatica: "NOA",
      ciudad: "San Miguel de Tucumán",
      tipoVivienda: "DEPARTAMENTO_BALCON",
      nivelSol: "MEDIO",
      priorizarAutoctonas: true,
    });

    expect(res.ok).toBe(true);
    if (res.ok) {
      createdUserId = res.user.id;
      expect(res.user.email).toBe(testEmail);
      expect(res.user.regionClimatica).toBe("NOA");
      expect(res.user.tipoVivienda).toBe("DEPARTAMENTO_BALCON");
      expect("passwordHash" in res.user).toBe(false);
    }
  });

  it("rechaza registro duplicado de email o username con conflicto 409", async () => {
    const authService = new AuthService();
    const dup = await authService.register({
      email: testEmail,
      username: `${testUsername}_2`,
      password: "PasswordSegura123",
      nombre: "Duplicado",
      regionClimatica: "NOA",
      ciudad: "Tucumán",
      tipoVivienda: "CASA_PATIO",
      nivelSol: "ALTO",
      priorizarAutoctonas: false,
    });

    expect(dup.ok).toBe(false);
    if (!dup.ok) {
      expect(dup.status).toBe(409);
    }
  });

  it("autentica credenciales válidas y rechaza contraseñas incorrectas", async () => {
    const authService = new AuthService();

    const valid = await authService.login({
      email: testEmail,
      password: "PasswordSegura123",
    });
    expect(valid.ok).toBe(true);

    const invalid = await authService.login({
      email: testEmail,
      password: "PasswordIncorrecta",
    });
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) {
      expect(invalid.status).toBe(401);
    }
  });

  it("consulta y actualiza el perfil de entorno y visibilidad de huerta", async () => {
    expect(createdUserId).not.toBeNull();
    const profileService = new ProfileService();

    const updated = await profileService.updateProfile(createdUserId!, {
      nombre: "Tester Actualizado",
      regionClimatica: "CENTRO",
      ciudad: "Córdoba",
      tipoVivienda: "CASA_PATIO",
      nivelSol: "ALTO",
      priorizarAutoctonas: false,
      huertaVisibleAmigos: false,
    });

    expect(updated).not.toBeNull();
    expect(updated?.regionClimatica).toBe("CENTRO");
    expect(updated?.tipoVivienda).toBe("CASA_PATIO");
    expect(updated?.priorizarAutoctonas).toBe(false);
    expect(updated?.huertaVisibleAmigos).toBe(false);

    const fetched = await profileService.getProfile(createdUserId!);
    expect(fetched?.ciudad).toBe("Córdoba");
  });
});
