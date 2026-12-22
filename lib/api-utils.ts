import { NextResponse } from "next/server";
import { StoreError } from "@/lib/store";

export async function readJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new StoreError("La solicitud no contiene un JSON válido.", 400);
  }
}

export function errorResponse(error: unknown): NextResponse {
  if (error instanceof StoreError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  console.error("[azul-api]", error instanceof Error ? error.message : String(error));
  return NextResponse.json({ error: "Ocurrió un error inesperado. Intenta nuevamente." }, { status: 500 });
}

export function unauthorizedResponse(): NextResponse {
  return NextResponse.json({ error: "Tu sesión expiró o no tienes permisos de administración." }, { status: 401 });
}
