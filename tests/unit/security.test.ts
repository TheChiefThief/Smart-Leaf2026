import { describe, expect, it, beforeAll } from "vitest";
import { hashPassword, verifyPassword } from "@/server/security/password";
import { createSessionToken, verifySessionToken } from "@/server/security/session";

beforeAll(() => {
  process.env.AUTH_SECRET = "test-secret-smartleaf-at-least-32-chars";
});

describe("Seguridad — Contraseñas (scrypt)", () => {
  it("genera hashes distintos con salt aleatorio y verifica correctamente", () => {
    const hash1 = hashPassword("SmartLeaf123!");
    const hash2 = hashPassword("SmartLeaf123!");

    expect(hash1).toContain(":");
    expect(hash1).not.toBe(hash2);
    expect(verifyPassword("SmartLeaf123!", hash1)).toBe(true);
    expect(verifyPassword("SmartLeaf123!", hash2)).toBe(true);
  });

  it("rechaza contraseñas incorrectas y formatos de hash inválidos", () => {
    const hash = hashPassword("ClaveSegura2026");

    expect(verifyPassword("ClaveIncorrecta", hash)).toBe(false);
    expect(verifyPassword("ClaveSegura2026", "hash-malformado")).toBe(false);
    expect(verifyPassword("ClaveSegura2026", "abc:def")).toBe(false);
  });
});

describe("Seguridad — Tokens de Sesión JWT (jose)", () => {
  it("crea y verifica un token de sesión con datos del usuario", async () => {
    const payload = {
      userId: "user_123",
      email: "julian@smartleaf.app",
      username: "julian_tuc",
      nombre: "Julián",
    };

    const token = await createSessionToken(payload);
    const verified = await verifySessionToken(token);

    expect(verified).not.toBeNull();
    expect(verified?.userId).toBe(payload.userId);
    expect(verified?.email).toBe(payload.email);
    expect(verified?.username).toBe(payload.username);
    expect(verified?.nombre).toBe(payload.nombre);
  });

  it("retorna null cuando el token fue alterado o es inválido", async () => {
    const token = await createSessionToken({
      userId: "user_123",
      email: "julian@smartleaf.app",
      username: "julian_tuc",
      nombre: "Julián",
    });

    const parts = token.split(".");
    const tampered = `${parts[0]}.${parts[1]}.firma-invalida`;

    expect(await verifySessionToken(tampered)).toBeNull();
    expect(await verifySessionToken("no-es-un-jwt")).toBeNull();
  });
});
