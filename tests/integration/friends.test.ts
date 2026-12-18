import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/server/security/password";
import { FriendsService } from "@/server/services/FriendsService";

const friendsService = new FriendsService();
const suffix = Date.now();
let userAId = "";
let userBId = "";
let userBUsername = "";

beforeAll(async () => {
  userBUsername = `friend_b_${suffix}`;
  const [userA, userB] = await Promise.all([
    prisma.usuario.create({
      data: {
        email: `friend_a_${suffix}@smartleaf.app`,
        username: `friend_a_${suffix}`,
        passwordHash: hashPassword("Test1234!"),
        nombre: "Amiga A",
      },
    }),
    prisma.usuario.create({
      data: {
        email: `friend_b_${suffix}@smartleaf.app`,
        username: userBUsername,
        passwordHash: hashPassword("Test1234!"),
        nombre: "Amigo B",
        huertaVisibleAmigos: true,
        plantas: {
          create: {
            apodo: "Romero de B",
            ubicacion: "Patio",
            frecuenciaRiegoDias: 4,
            proximoRiego: new Date(),
            estadoSalud: "SALUDABLE",
          },
        },
      },
    }),
  ]);

  userAId = userA.id;
  userBId = userB.id;
});

afterAll(async () => {
  await prisma.usuario.deleteMany({
    where: { id: { in: [userAId, userBId].filter(Boolean) } },
  });
});

describe("FriendsService - Solicitudes y visita de huerta", () => {
  it("gestiona búsqueda, solicitud, aceptación, privacidad y eliminación", async () => {
    const found = await friendsService.searchUsers(userAId, userBUsername);
    expect(found.some((u) => u.id === userBId)).toBe(true);

    // No permite auto-solicitud
    await expect(
      friendsService.sendFriendRequest(userAId, `friend_a_${suffix}`)
    ).rejects.toThrow();

    const pending = await friendsService.sendFriendRequest(userAId, userBUsername);
    expect(pending.estado).toBe("PENDIENTE");

    // Evita duplicados
    await expect(
      friendsService.sendFriendRequest(userAId, userBUsername)
    ).rejects.toThrow();

    // Antes de aceptar no puede visitar la huerta
    await expect(friendsService.getFriendGarden(userAId, userBUsername)).rejects.toThrow();

    // B acepta la solicitud
    const accepted = await friendsService.respondFriendRequest(userBId, pending.id, "ACEPTAR");
    expect(accepted.estado).toBe("ACEPTADA");

    // Ahora A puede ver la huerta de B
    const gardenVisible = await friendsService.getFriendGarden(userAId, userBUsername);
    expect(gardenVisible.visible).toBe(true);
    expect(gardenVisible.plantas.some((p) => p.apodo === "Romero de B")).toBe(true);

    // Si B oculta su huerta, se respeta privacidad
    await prisma.usuario.update({
      where: { id: userBId },
      data: { huertaVisibleAmigos: false },
    });
    const gardenHidden = await friendsService.getFriendGarden(userAId, userBUsername);
    expect(gardenHidden.visible).toBe(false);
    expect(gardenHidden.plantas).toHaveLength(0);

    // Eliminar amistad
    await friendsService.removeFriendship(userAId, pending.id);
    const overview = await friendsService.getSocialOverview(userAId);
    expect(overview.friends.some((f) => f.friend.id === userBId)).toBe(false);
  });
});
