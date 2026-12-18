import { prisma } from "@/lib/db";
import type { EnvProfileInput } from "@/lib/schemas/profile";
import { PUBLIC_USER_SELECT, type PublicUser } from "@/server/services/AuthService";

export class ProfileService {
  async getProfile(userId: string): Promise<PublicUser | null> {
    return prisma.usuario.findUnique({
      where: { id: userId },
      select: PUBLIC_USER_SELECT,
    });
  }

  async updateProfile(userId: string, input: EnvProfileInput): Promise<PublicUser | null> {
    const existing = await prisma.usuario.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!existing) return null;

    return prisma.usuario.update({
      where: { id: userId },
      data: {
        nombre: input.nombre,
        regionClimatica: input.regionClimatica,
        ciudad: input.ciudad,
        tipoVivienda: input.tipoVivienda,
        nivelSol: input.nivelSol,
        priorizarAutoctonas: input.priorizarAutoctonas,
        huertaVisibleAmigos: input.huertaVisibleAmigos,
      },
      select: PUBLIC_USER_SELECT,
    });
  }
}
