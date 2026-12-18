import { redirect } from "next/navigation";
import { LocalPlantScanner } from "@/components/LocalPlantScanner";
import type { PlantiePlantOption } from "@/components/PlantieWorkspace";
import { getSessionUser } from "@/server/security/session";
import { GardenService } from "@/server/services/GardenService";

const gardenService = new GardenService();

export default async function EscanearPage() {
  const session = await getSessionUser();
  if (!session) redirect("/login");

  const plants = await gardenService.listUserPlants(session.userId);
  const plantOptions: PlantiePlantOption[] = plants.map((p) => ({
    id: p.id,
    apodo: p.apodo,
    ubicacion: p.ubicacion,
  }));

  return <LocalPlantScanner userPlants={plantOptions} />;
}
