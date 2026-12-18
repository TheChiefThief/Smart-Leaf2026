import { NextResponse } from "next/server";
import { EnvProfileSchema } from "@/lib/schemas/profile";
import { getSessionUser } from "@/server/security/session";
import { ProfileService } from "@/server/services/ProfileService";

const profileService = new ProfileService();

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ message: "Debés iniciar sesión para acceder a tu perfil." }, { status: 401 });
  }

  const profile = await profileService.getProfile(session.userId);
  if (!profile) {
    return NextResponse.json({ message: "Perfil no encontrado." }, { status: 404 });
  }

  return NextResponse.json({ profile }, { status: 200 });
}

export async function PATCH(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ message: "Debés iniciar sesión para actualizar tu perfil." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = EnvProfileSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        message: "Revisá los datos de tu perfil.",
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const updated = await profileService.updateProfile(session.userId, parsed.data);
  if (!updated) {
    return NextResponse.json({ message: "Usuario no encontrado." }, { status: 404 });
  }

  return NextResponse.json({ profile: updated }, { status: 200 });
}
