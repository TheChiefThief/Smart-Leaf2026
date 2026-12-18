import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const timestamp = new Date().toISOString();

  try {
    const speciesCount = await prisma.especie.count();
    return NextResponse.json(
      {
        status: "ok",
        database: "connected",
        speciesCount,
        version: "2.1.0",
        timestamp,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      {
        status: "error",
        database: "disconnected",
        timestamp,
      },
      { status: 503 }
    );
  }
}
