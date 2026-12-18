import { NextResponse } from "next/server";
import { updatePlantSchema } from "@/lib/schemas/plants";
import { getSessionUser } from "@/server/security/session";
import { GardenService } from "@/server/services/GardenService";
import { handleServiceError } from "@/server/services/httpError";

const gardenService = new GardenService();

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ message: "No autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const plant = await gardenService.getUserPlant(session.userId, id);
    return NextResponse.json({ plant }, { status: 200 });
  } catch (error) {
    return handleServiceError(error, "Error al consultar la planta.");
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ message: "No autorizado." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = updatePlantSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        message: "Revisá los datos ingresados.",
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  try {
    const plant = await gardenService.updatePlant(session.userId, id, parsed.data);
    return NextResponse.json({ plant }, { status: 200 });
  } catch (error) {
    return handleServiceError(error, "Error al actualizar la planta.");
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
    const result = await gardenService.deletePlant(session.userId, id);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleServiceError(error, "Error al eliminar la planta.");
  }
}
