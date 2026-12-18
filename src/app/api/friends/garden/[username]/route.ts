import { NextResponse } from "next/server";
import { getSessionUser } from "@/server/security/session";
import { FriendsService } from "@/server/services/FriendsService";
import { handleServiceError } from "@/server/services/httpError";

const friendsService = new FriendsService();

export async function GET(
  _request: Request,
  context: { params: Promise<{ username: string }> }
) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ message: "No autorizado." }, { status: 401 });
  }

  const { username } = await context.params;
  try {
    const result = await friendsService.getFriendGarden(session.userId, username);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleServiceError(error, "No se pudo cargar la huerta.");
  }
}
