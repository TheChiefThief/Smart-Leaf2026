import { NextResponse } from "next/server";
import { ServiceError } from "@/server/services/ServiceError";

export function handleServiceError(error: unknown, fallbackMessage: string) {
  if (error instanceof ServiceError) {
    return NextResponse.json({ message: error.message }, { status: error.status });
  }
  console.error(fallbackMessage, error);
  return NextResponse.json({ message: fallbackMessage }, { status: 500 });
}
