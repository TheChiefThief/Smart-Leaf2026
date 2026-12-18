import { redirect } from "next/navigation";
import {
  PlantieWorkspace,
  type AnalysisHistoryDto,
  type PlantiePlantOption,
} from "@/components/PlantieWorkspace";
import { getActiveAiMode, getOllamaConfig } from "@/server/ai/OllamaAdapter";
import { getSessionUser } from "@/server/security/session";
import { DiagnosticService } from "@/server/services/DiagnosticService";
import { GardenService } from "@/server/services/GardenService";

const diagnosticService = new DiagnosticService();
const gardenService = new GardenService();

export default async function PlantiePage() {
  const session = await getSessionUser();
  if (!session) redirect("/login");

  const [plants, history] = await Promise.all([
    gardenService.listUserPlants(session.userId),
    diagnosticService.getRecentAnalyses(session.userId, 15),
  ]);

  const plantOptions: PlantiePlantOption[] = plants.map((p) => ({
    id: p.id,
    apodo: p.apodo,
    ubicacion: p.ubicacion,
  }));

  const historyDto: AnalysisHistoryDto[] = history.map((h) => ({
    id: h.id,
    origenMotor: h.origenMotor,
    especieDetectada: h.especieDetectada,
    estadoSalud: h.estadoSalud,
    mensajeUsuario: h.mensajeUsuario,
    resultadoDiagnostico: h.resultadoDiagnostico,
    createdAt: h.createdAt.toISOString(),
    plantaApodo: h.plantaUsuario?.apodo ?? null,
  }));

  const aiMode = getActiveAiMode();
  const { model: ollamaModel } = getOllamaConfig();

  return (
    <PlantieWorkspace
      aiMode={aiMode}
      ollamaModel={ollamaModel}
      userPlants={plantOptions}
      initialHistory={historyDto}
    />
  );
}
