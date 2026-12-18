import { NextResponse } from "next/server";
import { plantieChatSchema } from "@/lib/schemas/diagnostics";
import { getSessionUser } from "@/server/security/session";
import { DiagnosticService } from "@/server/services/DiagnosticService";
import { handleServiceError } from "@/server/services/httpError";

const diagnosticService = new DiagnosticService();

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ message: "No autorizado." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = plantieChatSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        message: "Escribí una consulta válida para Plantie.",
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const result = await diagnosticService.chatWithPlantie(
      session.userId,
      parsed.data
    );
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleServiceError(error, "No se pudo procesar la consulta de Plantie.");
  }
}
