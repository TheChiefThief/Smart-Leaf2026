import { NextResponse } from "next/server";
import { createPlantSchema } from "@/lib/schemas/plants";
import { getSessionUser } from "@/server/security/session";
import { GardenService } from "@/server/services/GardenService";
import { handleServiceError } from "@/server/services/httpError";

const gardenService = new GardenService();

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ message: "No autorizado." }, { status: 401 });
  }

  const plants = await gardenService.listUserPlants(session.userId);
  return NextResponse.json({ plants }, { status: 200 });
}

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ message: "No autorizado." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createPlantSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        message: "Revisá los datos de la planta.",
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const plant = await gardenService.createPlant(session.userId, parsed.data);
    return NextResponse.json({ plant }, { status: 201 });
  } catch (error) {
    return handleServiceError(error, "Error al agregar planta a tu huerta.");
  }
}
