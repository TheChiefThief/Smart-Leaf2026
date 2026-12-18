import { NextResponse } from "next/server";
import { friendRequestSchema } from "@/lib/schemas/friends";
import { getSessionUser } from "@/server/security/session";
import { FriendsService } from "@/server/services/FriendsService";
import { handleServiceError } from "@/server/services/httpError";

const friendsService = new FriendsService();

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ message: "No autorizado." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = friendRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        message: "Ingresá un nombre de usuario válido.",
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const friendship = await friendsService.sendFriendRequest(
      session.userId,
      parsed.data.username
    );
    return NextResponse.json({ friendship }, { status: 201 });
  } catch (error) {
    return handleServiceError(error, "No se pudo enviar la solicitud.");
  }
}
