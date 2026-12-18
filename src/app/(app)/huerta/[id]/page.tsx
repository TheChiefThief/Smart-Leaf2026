import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Droplets, Leaf, MapPin } from "lucide-react";
import { CareLogPanel, type CareEventDto } from "@/components/CareLogPanel";
import { SpeciesImage } from "@/components/SpeciesImage";
import { getSessionUser } from "@/server/security/session";
import { GardenService } from "@/server/services/GardenService";
import {
  ESTADO_SALUD_LABELS,
  type EstadoSalud,
} from "@/lib/schemas/plants";

const gardenService = new GardenService();

export default async function PlantDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSessionUser();
  if (!session) redirect("/login");

  const { id } = await params;
  let plant;
  try {
    plant = await gardenService.getUserPlant(session.userId, id);
  } catch {
    notFound();
  }

  const eventsDto: CareEventDto[] = plant.eventos.map((ev) => ({
    id: ev.id,
    tipo: ev.tipo,
    fecha: ev.fecha.toISOString(),
    notas: ev.notas,
  }));

  return (
    <div className="space-y-4">
      <Link
        href="/huerta"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B5E20] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver a Mi Huerta
      </Link>

      <section className="rounded-2xl border border-green-100 bg-white p-4 shadow-sm">
        <div className="flex items-start gap-3.5">
          <SpeciesImage
            src={plant.imagenUrl ?? plant.especie?.imagenUrl}
            alt={plant.apodo}
            className="h-20 w-20 rounded-xl object-cover"
          />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1 className="text-lg font-bold text-gray-900">{plant.apodo}</h1>
              <span className="rounded-full bg-[#E8F5E9] px-2.5 py-0.5 text-xs font-semibold text-[#1B5E20]">
                {ESTADO_SALUD_LABELS[plant.estadoSalud as EstadoSalud] ??
                  plant.estadoSalud}
              </span>
            </div>

            {plant.especie ? (
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-600">
                <Link
                  href={`/guia/${plant.especie.id}`}
                  className="font-medium text-[#2E7D32] hover:underline"
                >
                  {plant.especie.nombreComun} ({plant.especie.nombreCientifico})
                </Link>
                {plant.especie.esAutoctona ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F5E9] px-2 py-0.5 text-[10px] font-semibold text-[#1B5E20]">
                    <Leaf className="h-3 w-3" />
                    Autóctona
                  </span>
                ) : null}
              </div>
            ) : (
              <p className="mt-1 text-xs text-gray-500">Planta personalizada</p>
            )}

            <div className="mt-3 flex flex-wrap gap-3 text-xs text-gray-600">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-gray-400" />
                {plant.ubicacion}
              </span>
              <span className="inline-flex items-center gap-1">
                <Droplets className="h-3.5 w-3.5 text-sky-600" />
                Cada {plant.frecuenciaRiegoDias} días · Próximo:{" "}
                {plant.proximoRiego.toLocaleDateString("es-AR")}
              </span>
            </div>
          </div>
        </div>
      </section>

      <CareLogPanel plantId={plant.id} initialEvents={eventsDto} />
    </div>
  );
}
