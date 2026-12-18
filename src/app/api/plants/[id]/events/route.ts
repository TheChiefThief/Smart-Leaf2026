import { NextResponse } from "next/server";
import { createCareEventSchema } from "@/lib/schemas/plants";
import { getSessionUser } from "@/server/security/session";
import { GardenService } from "@/server/services/GardenService";
import { handleServiceError } from "@/server/services/httpError";

const gardenService = new GardenService();

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ message: "No autorizado." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createCareEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        message: "Revisá los datos del evento de cuidado.",
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  try {
    const result = await gardenService.registerCareEvent(session.userId, id, parsed.data);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleServiceError(error, "Error al registrar el cuidado.");
  }
}
