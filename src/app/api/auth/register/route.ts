import { NextResponse } from "next/server";
import { RegisterSchema } from "@/lib/schemas/auth";
import { AuthService } from "@/server/services/AuthService";
import { createSessionToken, setSessionCookie } from "@/server/security/session";

const authService = new AuthService();

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = RegisterSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          message: "Revisá los datos ingresados.",
          errors: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await authService.register(parsed.data);
    if (!result.ok) {
      return NextResponse.json({ message: result.message }, { status: result.status });
    }

    const token = await createSessionToken({
      userId: result.user.id,
      email: result.user.email,
      username: result.user.username,
      nombre: result.user.nombre,
    });
    await setSessionCookie(token);

    return NextResponse.json({ user: result.user }, { status: 201 });
  } catch (error) {
    console.error("Error en POST /api/auth/register:", error);
    return NextResponse.json(
      { message: "No pudimos completar el registro. Intentá nuevamente." },
      { status: 500 }
    );
  }
}
