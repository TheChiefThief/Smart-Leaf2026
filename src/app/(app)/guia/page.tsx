import Link from "next/link";
import { redirect } from "next/navigation";
import { MapPin, Settings2, Sun } from "lucide-react";
import { CatalogExplorer } from "@/components/CatalogExplorer";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/server/security/session";
import { CatalogService } from "@/server/services/CatalogService";
import {
  REGION_LABELS,
  SOL_LABELS,
  VIVIENDA_LABELS,
  type NivelSol,
  type RegionClimatica,
  type TipoVivienda,
} from "@/server/domain/envTypes";

const catalogService = new CatalogService();

export default async function GuiaPage() {
  const session = await getSessionUser();
  if (!session) redirect("/login");

  const user = await prisma.usuario.findUnique({
    where: { id: session.userId },
    select: {
      nombre: true,
      regionClimatica: true,
      ciudad: true,
      tipoVivienda: true,
      nivelSol: true,
      priorizarAutoctonas: true,
    },
  });

  if (!user) redirect("/login");

  const [initialData, totalCatalogCount] = await Promise.all([
    catalogService.searchSpecies({
      soloCompatibles: true,
      page: 1,
      pageSize: 24,
      userProfile: user,
    }),
    prisma.especie.count(),
  ]);

  const regionLabel =
    REGION_LABELS[user.regionClimatica as RegionClimatica] ?? user.regionClimatica;
  const viviendaLabel =
    VIVIENDA_LABELS[user.tipoVivienda as TipoVivienda] ?? user.tipoVivienda;
  const solLabel = SOL_LABELS[user.nivelSol as NivelSol] ?? user.nivelSol;

  const defaultUbicacion =
    user.tipoVivienda === "CASA_PATIO"
      ? "Patio"
      : user.tipoVivienda === "DEPARTAMENTO_BALCON"
        ? "Balcón"
        : "Interior";

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-green-200 bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#2E7D32]">
              Guía botánica ({totalCatalogCount.toLocaleString("es-AR")} especies)
            </p>
            <h1 className="mt-0.5 text-lg font-bold text-gray-900">
              ¿Qué podés plantar, {user.nombre.split(" ")[0]}?
            </h1>
          </div>
          <Link
            href="/perfil"
            className="inline-flex items-center gap-1 rounded-xl border border-green-200 bg-[#F7FAF7] px-3 py-1.5 text-xs font-semibold text-[#1B5E20] hover:bg-[#E8F5E9]"
          >
            <Settings2 className="h-3.5 w-3.5" />
            Editar espacio
          </Link>
        </div>

        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F5E9] px-2.5 py-1 font-medium text-[#1B5E20]">
            <MapPin className="h-3.5 w-3.5" />
            {user.ciudad} ({regionLabel.split(" ")[0]})
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 font-medium text-gray-700">
            {viviendaLabel}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 font-medium text-amber-800">
            <Sun className="h-3.5 w-3.5" />
            {solLabel}
          </span>
        </div>
      </section>

      <CatalogExplorer
        initialData={initialData}
        totalCatalogCount={totalCatalogCount}
        defaultUbicacion={defaultUbicacion}
      />
    </div>
  );
}
