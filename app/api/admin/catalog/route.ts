import { NextRequest, NextResponse } from "next/server";
import { readJsonBody, errorResponse, unauthorizedResponse } from "@/lib/api-utils";
import { isAdminRequest } from "@/lib/auth";
import { getAdminData, saveCatalog, StoreError } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) return unauthorizedResponse();
  try {
    const data = await getAdminData();
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  if (!isAdminRequest(request)) return unauthorizedResponse();
  try {
    const body = (await readJsonBody(request)) as { products?: unknown };
    if (!body || !("products" in body)) throw new StoreError("Falta la lista de productos.");
    const products = await saveCatalog(body.products);
    return NextResponse.json({ ok: true, products, updatedAt: new Date().toISOString() });
  } catch (error) {
    return errorResponse(error);
  }
}
