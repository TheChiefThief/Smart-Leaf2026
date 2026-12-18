import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/server/security/session";
import { CatalogService } from "@/server/services/CatalogService";

const catalogService = new CatalogService();

export async function GET(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json(
      { message: "Debés iniciar sesión para explorar el catálogo." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") ?? undefined;
  const categoria = searchParams.get("categoria") ?? undefined;
  const soloAutoctonas = searchParams.get("autoctonas") === "true";
  const compatiblesParam = searchParams.get("compatibles");
  const soloCompatibles = compatiblesParam === null ? true : compatiblesParam === "true";
  const page = Number(searchParams.get("page") ?? "1") || 1;
  const pageSize = Number(searchParams.get("pageSize") ?? "24") || 24;

  const user = await prisma.usuario.findUnique({
    where: { id: session.userId },
    select: {
      regionClimatica: true,
      tipoVivienda: true,
      nivelSol: true,
      priorizarAutoctonas: true,
    },
  });

  if (!user) {
    return NextResponse.json({ message: "Usuario no encontrado." }, { status: 404 });
  }

  const result = await catalogService.searchSpecies({
    q,
    categoria,
    soloAutoctonas,
    soloCompatibles,
    page,
    pageSize,
    userProfile: user,
  });

  return NextResponse.json(result, { status: 200 });
}
