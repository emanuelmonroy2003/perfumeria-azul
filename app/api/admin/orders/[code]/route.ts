import { NextRequest, NextResponse } from "next/server";
import { readJsonBody, errorResponse, unauthorizedResponse } from "@/lib/api-utils";
import { isAdminRequest } from "@/lib/auth";
import { updateOrderStatus } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export async function PATCH(request: NextRequest, context: { params: { code: string } }) {
  if (!isAdminRequest(request)) return unauthorizedResponse();
  try {
    const body = (await readJsonBody(request)) as { action?: unknown };
    const result = await updateOrderStatus(context.params.code, body?.action);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return errorResponse(error);
  }
}
