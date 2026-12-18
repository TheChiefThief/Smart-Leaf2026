import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/server/security/session";

export async function POST() {
  await clearSessionCookie();
  return NextResponse.json({ message: "Sesión cerrada correctamente." }, { status: 200 });
}
