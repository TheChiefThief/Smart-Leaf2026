import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Leaf, Lock, MapPin, Sprout } from "lucide-react";
import { AddToGardenButton } from "@/components/AddToGardenButton";
import { SpeciesImage } from "@/components/SpeciesImage";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/server/security/session";
import { FriendsService } from "@/server/services/FriendsService";
import { ServiceError } from "@/server/services/ServiceError";
import {
  REGION_LABELS,
  VIVIENDA_LABELS,
  type RegionClimatica,
  type TipoVivienda,
} from "@/server/domain/envTypes";

const friendsService = new FriendsService();

export default async function FriendGardenPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const session = await getSessionUser();
  if (!session) redirect("/login");

  const { username } = await params;

  const [viewer, gardenResult] = await Promise.all([
    prisma.usuario.findUnique({
      where: { id: session.userId },
      select: { tipoVivienda: true },
    }),
    friendsService.getFriendGarden(session.userId, username).catch((err) => {
      if (err instanceof ServiceError) return { error: err.message } as const;
      throw err;
    }),
  ]);

  if ("error" in gardenResult) {
    return (
      <div className="space-y-4">
        <Link
          href="/amigos"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B5E20] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Volver a Amigos
        </Link>

        <div className="rounded-2xl border border-amber-200 bg-white p-6 text-center">
          <Lock className="mx-auto h-9 w-9 text-amber-600" />
          <h1 className="mt-2 text-base font-bold text-gray-900">
            No podés acceder a esta huerta
          </h1>
          <p className="mt-1 text-xs text-gray-600">{gardenResult.error}</p>
        </div>
      </div>
    );
  }

  const { friend, visible, plantas } = gardenResult;
  const defaultUbicacion =
    viewer?.tipoVivienda === "CASA_PATIO"
      ? "Patio"
      : viewer?.tipoVivienda === "DEPARTAMENTO_BALCON"
        ? "Balcón"
        : "Interior";

  return (
    <div className="space-y-4">
      <Link
        href="/amigos"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B5E20] hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver a Amigos
      </Link>

      <section className="rounded-2xl border border-green-200 bg-white p-4 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#2E7D32]">
              Huerta compartida (solo lectura)
            </p>
            <h1 className="mt-0.5 text-lg font-bold text-gray-900">
              Huerta de {friend.nombre}
            </h1>
            <p className="text-xs text-gray-500">
              @{friend.username} · {friend.ciudad} (
              {REGION_LABELS[friend.regionClimatica as RegionClimatica]?.split(" ")[0] ??
                friend.regionClimatica}
              ) ·{" "}
              {VIVIENDA_LABELS[friend.tipoVivienda as TipoVivienda] ??
                friend.tipoVivienda}
            </p>
          </div>
          <span className="rounded-full bg-[#E8F5E9] px-3 py-1 text-xs font-semibold text-[#1B5E20]">
            {plantas.length} plantas
          </span>
        </div>
      </section>

      {!visible ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
          <Lock className="mx-auto h-9 w-9 text-gray-400" />
          <h2 className="mt-2 text-base font-semibold text-gray-900">
            Huerta privada temporalmente
          </h2>
          <p className="mt-1 text-xs text-gray-600">
            @{friend.username} ocultó su huerta en la configuración de privacidad.
          </p>
        </div>
      ) : plantas.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-green-300 bg-white p-8 text-center">
          <Sprout className="mx-auto h-9 w-9 text-[#2E7D32]" />
          <p className="mt-2 text-sm text-gray-600">
            @{friend.username} todavía no agregó plantas a su huerta.
          </p>
        </div>
      ) : (
        <div className="grid gap-3">
          {plantas.map((p) => (
            <article
              key={p.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-green-100 bg-white p-3.5 shadow-sm"
            >
              <div className="flex min-w-0 items-center gap-3">
                <SpeciesImage
                  src={p.imagenUrl ?? p.especie?.imagenUrl}
                  alt={p.apodo}
                  className="h-14 w-14 shrink-0 rounded-xl object-cover"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h2 className="truncate text-sm font-bold text-gray-900">
                      {p.apodo}
                    </h2>
                    {p.especie?.esAutoctona ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F5E9] px-2 py-0.5 text-[10px] font-semibold text-[#1B5E20]">
                        <Leaf className="h-3 w-3" />
                        Autóctona
                      </span>
                    ) : null}
                  </div>
                  <p className="truncate text-xs text-gray-500">
                    {p.especie?.nombreComun ?? "Planta personalizada"}
                  </p>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-gray-500">
                    <MapPin className="h-3 w-3" />
                    {p.ubicacion}
                  </p>
                </div>
              </div>

              {p.especie ? (
                <AddToGardenButton
                  especieId={p.especie.id}
                  nombreComun={p.especie.nombreComun}
                  frecuenciaRiegoSugerida={p.especie.frecuenciaRiegoDias}
                  defaultUbicacion={defaultUbicacion}
                  label="Plantar"
                  compact
                />
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
