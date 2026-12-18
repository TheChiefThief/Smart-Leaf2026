import { prisma } from "@/lib/db";
import { ServiceError } from "@/server/services/ServiceError";

const FRIEND_USER_SELECT = {
  id: true,
  username: true,
  nombre: true,
  ciudad: true,
  regionClimatica: true,
  tipoVivienda: true,
  huertaVisibleAmigos: true,
} as const;

export type PublicFriendUser = {
  id: string;
  username: string;
  nombre: string;
  ciudad: string;
  regionClimatica: string;
  tipoVivienda: string;
  huertaVisibleAmigos: boolean;
};

export type UserSearchRelation =
  | "NONE"
  | "ACEPTADA"
  | "PENDIENTE_ENVIADA"
  | "PENDIENTE_RECIBIDA";

export class FriendsService {
  async getSocialOverview(userId: string) {
    const rows = await prisma.amistad.findMany({
      where: {
        OR: [{ solicitanteId: userId }, { destinatarioId: userId }],
      },
      include: {
        solicitante: { select: FRIEND_USER_SELECT },
        destinatario: { select: FRIEND_USER_SELECT },
      },
      orderBy: { createdAt: "desc" },
    });

    const friends: Array<{
      friendshipId: string;
      createdAt: Date;
      friend: PublicFriendUser;
    }> = [];
    const pendingReceived: Array<{
      friendshipId: string;
      createdAt: Date;
      from: PublicFriendUser;
    }> = [];
    const pendingSent: Array<{
      friendshipId: string;
      createdAt: Date;
      to: PublicFriendUser;
    }> = [];

    for (const row of rows) {
      if (row.estado === "ACEPTADA") {
        friends.push({
          friendshipId: row.id,
          createdAt: row.createdAt,
          friend: row.solicitanteId === userId ? row.destinatario : row.solicitante,
        });
      } else if (row.estado === "PENDIENTE") {
        if (row.destinatarioId === userId) {
          pendingReceived.push({
            friendshipId: row.id,
            createdAt: row.createdAt,
            from: row.solicitante,
          });
        } else {
          pendingSent.push({
            friendshipId: row.id,
            createdAt: row.createdAt,
            to: row.destinatario,
          });
        }
      }
    }

    return { friends, pendingReceived, pendingSent };
  }

  async searchUsers(userId: string, query: string) {
    const clean = query.trim().replace(/^@/, "");
    if (clean.length < 2) {
      return [];
    }

    const users = await prisma.usuario.findMany({
      where: {
        id: { not: userId },
        OR: [
          { username: { contains: clean } },
          { nombre: { contains: clean } },
          { ciudad: { contains: clean } },
        ],
      },
      select: FRIEND_USER_SELECT,
      take: 15,
      orderBy: { nombre: "asc" },
    });

    if (users.length === 0) return [];

    const targetIds = users.map((u) => u.id);
    const relations = await prisma.amistad.findMany({
      where: {
        OR: [
          { solicitanteId: userId, destinatarioId: { in: targetIds } },
          { destinatarioId: userId, solicitanteId: { in: targetIds } },
        ],
      },
    });

    return users.map((u) => {
      const rel = relations.find(
        (r) => r.solicitanteId === u.id || r.destinatarioId === u.id
      );
      let relationStatus: UserSearchRelation = "NONE";
      if (rel) {
        if (rel.estado === "ACEPTADA") {
          relationStatus = "ACEPTADA";
        } else if (rel.solicitanteId === userId) {
          relationStatus = "PENDIENTE_ENVIADA";
        } else {
          relationStatus = "PENDIENTE_RECIBIDA";
        }
      }
      return {
        ...u,
        relationStatus,
        friendshipId: rel?.id ?? null,
      };
    });
  }

  async sendFriendRequest(userId: string, targetUsername: string) {
    const username = targetUsername.trim().replace(/^@/, "").toLowerCase();
    const target = await prisma.usuario.findUnique({
      where: { username },
      select: { id: true, username: true },
    });

    if (!target) {
      throw new ServiceError(`No encontramos ningún usuario con @${username}.`, 404);
    }
    if (target.id === userId) {
      throw new ServiceError("No podés enviarte una solicitud de amistad a vos mismo.", 400);
    }

    const existing = await prisma.amistad.findFirst({
      where: {
        OR: [
          { solicitanteId: userId, destinatarioId: target.id },
          { solicitanteId: target.id, destinatarioId: userId },
        ],
      },
    });

    if (existing) {
      if (existing.estado === "ACEPTADA") {
        throw new ServiceError("Ya son amigos.", 409);
      }
      throw new ServiceError("Ya existe una solicitud de amistad pendiente.", 409);
    }

    return prisma.amistad.create({
      data: {
        solicitanteId: userId,
        destinatarioId: target.id,
        estado: "PENDIENTE",
      },
    });
  }

  async respondFriendRequest(
    userId: string,
    friendshipId: string,
    action: "ACEPTAR" | "RECHAZAR"
  ) {
    const friendship = await prisma.amistad.findUnique({
      where: { id: friendshipId },
    });
    if (!friendship) {
      throw new ServiceError("Solicitud de amistad no encontrada.", 404);
    }
    if (friendship.destinatarioId !== userId) {
      throw new ServiceError("Solo el destinatario puede responder esta solicitud.", 403);
    }
    if (friendship.estado !== "PENDIENTE") {
      throw new ServiceError("Esta solicitud ya fue procesada.", 400);
    }

    if (action === "ACEPTAR") {
      return prisma.amistad.update({
        where: { id: friendshipId },
        data: { estado: "ACEPTADA" },
      });
    }

    await prisma.amistad.delete({ where: { id: friendshipId } });
    return { id: friendshipId, estado: "RECHAZADA" as const };
  }

  async removeFriendship(userId: string, friendshipId: string) {
    const friendship = await prisma.amistad.findUnique({
      where: { id: friendshipId },
    });
    if (!friendship) {
      throw new ServiceError("Relación de amistad no encontrada.", 404);
    }
    if (friendship.solicitanteId !== userId && friendship.destinatarioId !== userId) {
      throw new ServiceError("No tenés permisos para eliminar esta relación.", 403);
    }

    await prisma.amistad.delete({ where: { id: friendshipId } });
    return { deletedId: friendshipId };
  }

  async getFriendGarden(viewerId: string, username: string) {
    const clean = username.trim().replace(/^@/, "").toLowerCase();
    const target = await prisma.usuario.findUnique({
      where: { username: clean },
      select: FRIEND_USER_SELECT,
    });

    if (!target) {
      throw new ServiceError(`No existe el usuario @${clean}.`, 404);
    }

    const isSelf = target.id === viewerId;
    if (!isSelf) {
      const friendship = await prisma.amistad.findFirst({
        where: {
          estado: "ACEPTADA",
          OR: [
            { solicitanteId: viewerId, destinatarioId: target.id },
            { solicitanteId: target.id, destinatarioId: viewerId },
          ],
        },
      });
      if (!friendship) {
        throw new ServiceError(
          "Solo podés visitar la huerta de amigos que aceptaron tu solicitud.",
          403
        );
      }
    }

    if (!target.huertaVisibleAmigos && !isSelf) {
      return {
        friend: target,
        visible: false,
        plantas: [],
      };
    }

    const plantas = await prisma.plantaUsuario.findMany({
      where: { usuarioId: target.id },
      include: { especie: true },
      orderBy: { createdAt: "desc" },
    });

    return {
      friend: target,
      visible: true,
      plantas,
    };
  }
}
