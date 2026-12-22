import { NextRequest, NextResponse } from "next/server";
import { readJsonBody, errorResponse } from "@/lib/api-utils";
import { createOrderRecord, StoreError } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

type Attempt = { count: number; resetAt: number };
const attempts = new Map<string, Attempt>();
const MAX_ORDERS = 15;
const WINDOW_MS = 10 * 60 * 1000;

function clientKey(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local"
  );
}

export async function POST(request: NextRequest) {
  try {
    const now = Date.now();
    const key = clientKey(request);
    const current = attempts.get(key);
    if (current && current.resetAt > now && current.count >= MAX_ORDERS) {
      throw new StoreError("Has generado varios pedidos seguidos. Espera unos minutos o escríbenos por WhatsApp.", 429);
    }
    const body = await readJsonBody(request);
    const result = await createOrderRecord(body);
    attempts.set(key, {
      count: current && current.resetAt > now ? current.count + 1 : 1,
      resetAt: current && current.resetAt > now ? current.resetAt : now + WINDOW_MS,
    });
    return NextResponse.json(
      { order: result.order, message: result.message, whatsappUrl: result.whatsappUrl },
      { status: 201 },
    );
  } catch (error) {
    return errorResponse(error);
  }
}
