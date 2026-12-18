import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  Droplets,
  Home,
  Leaf,
  MapPin,
  Sun,
} from "lucide-react";
import { AddToGardenButton } from "@/components/AddToGardenButton";
import { SpeciesImage } from "@/components/SpeciesImage";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/server/security/session";
import { CatalogService } from "@/server/services/CatalogService";
import { SOL_LABELS, type NivelSol } from "@/server/domain/envTypes";

const catalogService = new CatalogService();

export default async function SpeciesDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSessionUser();
  if (!session) redirect("/login");

  const { id } = await params;
  const [species, user] = await Promise.all([
    catalogService.getSpeciesById(id),
    prisma.usuario.findUnique({
      where: { id: session.userId },
      select: { tipoVivienda: true },
    }),
  ]);

  if (!species) notFound();

  const defaultUbicacion =
    user?.tipoVivienda === "CASA_PATIO"
      ? "Patio"
      : user?.tipoVivienda === "DEPARTAMENTO_BALCON"
        ? "Balcón"
        : "Interior";

  return (
    <div className="space-y-4">
      <Link
        href="/guia"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B5E20] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver a la Guía
      </Link>

      <section className="overflow-hidden rounded-2xl border border-green-100 bg-white shadow-sm">
        <div className="relative h-56 w-full bg-[#E8F5E9]">
          <SpeciesImage
            src={species.imagenUrl}
            alt={species.nombreComun}
            className="h-full w-full object-cover"
          />
        </div>

        <div className="space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h1 className="text-xl font-bold text-gray-900">
                {species.nombreComun}
              </h1>
              <p className="text-sm italic text-gray-500">
                {species.nombreCientifico}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700">
                {species.categoria}
              </span>
              {species.esAutoctona ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F5E9] px-3 py-1 text-xs font-semibold text-[#1B5E20]">
                  <Leaf className="h-3.5 w-3.5" />
                  Autóctona
                </span>
              ) : null}
            </div>
          </div>

          <p className="text-sm leading-relaxed text-gray-700">
            {species.descripcion}
          </p>

          <div className="grid gap-3 rounded-xl bg-[#F7FAF7] p-4 text-xs text-gray-700 sm:grid-cols-2">
            <div className="flex items-start gap-2">
              <Sun className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              <div>
                <p className="font-semibold text-gray-900">Luz solar</p>
                <p>
                  {SOL_LABELS[species.solRequerido as NivelSol] ?? species.solRequerido}
                  {" — "}
                  {species.luzDetalle}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <Droplets className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
              <div>
                <p className="font-semibold text-gray-900">Riego y humedad</p>
                <p>
                  Cada {species.frecuenciaRiegoDias} días — {species.humedadDetalle}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#2E7D32]" />
              <div>
                <p className="font-semibold text-gray-900">Regiones y clima</p>
                <p>
                  {species.regionesCompatibles.split(",").join(", ")} ({species.climaIdeal})
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <Home className="mt-0.5 h-4 w-4 shrink-0 text-[#2E7D32]" />
              <div>
                <p className="font-semibold text-gray-900">Espacio recomendado</p>
                <p>
                  {species.aptoDepartamento
                    ? "Apta para departamento / maceta y casa"
                    : "Ideal para patio amplio o jardín en suelo"}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2 sm:col-span-2">
              <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#2E7D32]" />
              <div>
                <p className="font-semibold text-gray-900">Temporadas sugeridas</p>
                <p>{species.temporadasSiembra.split(",").join(", ")}</p>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <AddToGardenButton
              especieId={species.id}
              nombreComun={species.nombreComun}
              frecuenciaRiegoSugerida={species.frecuenciaRiegoDias}
              defaultUbicacion={defaultUbicacion}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
