import { NextResponse } from "next/server";
import { ruleDiagnosisSchema } from "@/lib/schemas/diagnostics";
import { getSessionUser } from "@/server/security/session";
import { DiagnosticService } from "@/server/services/DiagnosticService";
import { handleServiceError } from "@/server/services/httpError";

const diagnosticService = new DiagnosticService();

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ message: "No autorizado." }, { status: 401 });
  }

  const [rules, history] = await Promise.all([
    diagnosticService.listRules(),
    diagnosticService.getRecentAnalyses(session.userId, 15),
  ]);

  return NextResponse.json({ rules, history }, { status: 200 });
}

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ message: "No autorizado." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = ruleDiagnosisSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        message: "Revisá los síntomas seleccionados.",
        errors: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const result = await diagnosticService.diagnoseByRules(
      session.userId,
      parsed.data
    );
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleServiceError(error, "No se pudo ejecutar el diagnóstico.");
  }
}
