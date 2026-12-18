import { NextResponse } from "next/server";
import { getSessionUser } from "@/server/security/session";
import { FriendsService } from "@/server/services/FriendsService";

const friendsService = new FriendsService();

export async function GET(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ message: "No autorizado." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q");

  if (q !== null) {
    const users = await friendsService.searchUsers(session.userId, q);
    return NextResponse.json({ users }, { status: 200 });
  }

  const overview = await friendsService.getSocialOverview(session.userId);
  return NextResponse.json(overview, { status: 200 });
}
