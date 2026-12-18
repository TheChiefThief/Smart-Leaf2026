import { NextResponse } from "next/server";
import { getSessionUser } from "@/server/security/session";
import { ProfileService } from "@/server/services/ProfileService";

const profileService = new ProfileService();

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ message: "No autenticado." }, { status: 401 });
  }

  const user = await profileService.getProfile(session.userId);
  if (!user) {
    return NextResponse.json({ message: "Sesión no válida." }, { status: 401 });
  }

  return NextResponse.json({ user }, { status: 200 });
}
