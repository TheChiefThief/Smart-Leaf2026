import { prisma } from "@/lib/db";
import type { LoginInput, RegisterInput } from "@/lib/schemas/auth";
import { hashPassword, verifyPassword } from "@/server/security/password";

export const PUBLIC_USER_SELECT = {
  id: true,
  email: true,
  username: true,
  nombre: true,
  regionClimatica: true,
  ciudad: true,
  tipoVivienda: true,
  nivelSol: true,
  priorizarAutoctonas: true,
  huertaVisibleAmigos: true,
  createdAt: true,
} as const;

export interface PublicUser {
  id: string;
  email: string;
  username: string;
  nombre: string;
  regionClimatica: string;
  ciudad: string;
  tipoVivienda: string;
  nivelSol: string;
  priorizarAutoctonas: boolean;
  huertaVisibleAmigos: boolean;
  createdAt: Date;
}

export type AuthResult =
  | { ok: true; user: PublicUser }
  | { ok: false; status: 401 | 409; message: string };

export class AuthService {
  async register(input: RegisterInput): Promise<AuthResult> {
    const existing = await prisma.usuario.findFirst({
      where: {
        OR: [{ email: input.email }, { username: input.username }],
      },
      select: { email: true, username: true },
    });

    if (existing) {
      const conflictField =
        existing.email === input.email
          ? "Ya existe una cuenta registrada con ese correo electrónico."
          : "Ese nombre de usuario ya está en uso. Probá con otro.";
      return { ok: false, status: 409, message: conflictField };
    }

    const user = await prisma.usuario.create({
      data: {
        email: input.email,
        username: input.username,
        passwordHash: hashPassword(input.password),
        nombre: input.nombre,
        regionClimatica: input.regionClimatica,
        ciudad: input.ciudad,
        tipoVivienda: input.tipoVivienda,
        nivelSol: input.nivelSol,
        priorizarAutoctonas: input.priorizarAutoctonas,
      },
      select: PUBLIC_USER_SELECT,
    });

    return { ok: true, user };
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const found = await prisma.usuario.findUnique({
      where: { email: input.email },
      select: {
        ...PUBLIC_USER_SELECT,
        passwordHash: true,
      },
    });

    if (!found || !verifyPassword(input.password, found.passwordHash)) {
      return {
        ok: false,
        status: 401,
        message: "Correo o contraseña incorrectos. Verificá tus datos e intentá nuevamente.",
      };
    }

    const { passwordHash: _omitted, ...user } = found;
    void _omitted;
    return { ok: true, user };
  }
}
