import { NextResponse } from "next/server";
import { getSessionUser } from "@/server/security/session";
import { CatalogService } from "@/server/services/CatalogService";

const catalogService = new CatalogService();

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ message: "No autorizado." }, { status: 401 });
  }

  const { id } = await context.params;
  const species = await catalogService.getSpeciesById(id);
  if (!species) {
    return NextResponse.json({ message: "Especie no encontrada." }, { status: 404 });
  }

  return NextResponse.json({ species }, { status: 200 });
}
