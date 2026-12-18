import { NextResponse } from "next/server";
import { scannerSaveSchema } from "@/lib/schemas/diagnostics";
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
  const parsed = scannerSaveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        message: "Revisá los datos del escaneo visual.",
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const result = await diagnosticService.saveScannerAnalysis(
      session.userId,
      parsed.data
    );
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleServiceError(error, "No se pudo guardar el análisis visual.");
  }
}
