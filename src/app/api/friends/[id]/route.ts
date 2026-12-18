import { NextResponse } from "next/server";
import { respondFriendSchema } from "@/lib/schemas/friends";
import { getSessionUser } from "@/server/security/session";
import { FriendsService } from "@/server/services/FriendsService";
import { handleServiceError } from "@/server/services/httpError";

const friendsService = new FriendsService();

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ message: "No autorizado." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = respondFriendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Acción inválida." },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  try {
    const result = await friendsService.respondFriendRequest(
      session.userId,
      id,
      parsed.data.action
    );
    return NextResponse.json({ friendship: result }, { status: 200 });
  } catch (error) {
    return handleServiceError(error, "No se pudo procesar la solicitud.");
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ message: "No autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const result = await friendsService.removeFriendship(session.userId, id);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleServiceError(error, "No se pudo eliminar la relación.");
  }
}
