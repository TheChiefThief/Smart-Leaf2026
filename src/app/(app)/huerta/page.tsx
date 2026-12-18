import { redirect } from "next/navigation";
import { GardenManager, type PlantDto } from "@/components/GardenManager";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/server/security/session";
import { GardenService } from "@/server/services/GardenService";

const gardenService = new GardenService();

export default async function HuertaPage() {
  const session = await getSessionUser();
  if (!session) redirect("/login");

  const [plants, user] = await Promise.all([
    gardenService.listUserPlants(session.userId),
    prisma.usuario.findUnique({
      where: { id: session.userId },
      select: { tipoVivienda: true },
    }),
  ]);

  const serialized: PlantDto[] = plants.map((p) => ({
    id: p.id,
    apodo: p.apodo,
    ubicacion: p.ubicacion,
    frecuenciaRiegoDias: p.frecuenciaRiegoDias,
    ultimoRiego: p.ultimoRiego.toISOString(),
    proximoRiego: p.proximoRiego.toISOString(),
    estadoSalud: p.estadoSalud,
    imagenUrl: p.imagenUrl,
    especie: p.especie
      ? {
          id: p.especie.id,
          nombreComun: p.especie.nombreComun,
          nombreCientifico: p.especie.nombreCientifico,
          esAutoctona: p.especie.esAutoctona,
          imagenUrl: p.especie.imagenUrl,
        }
      : null,
  }));

  const defaultUbicacion =
    user?.tipoVivienda === "CASA_PATIO"
      ? "Patio"
      : user?.tipoVivienda === "DEPARTAMENTO_BALCON"
        ? "Balcón"
        : "Interior";

  return (
    <GardenManager
      initialPlants={serialized}
      defaultUbicacion={defaultUbicacion}
    />
  );
}
