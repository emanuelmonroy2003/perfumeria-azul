import { NextRequest, NextResponse } from "next/server";
import { errorResponse, readJsonBody, unauthorizedResponse } from "@/lib/api-utils";
import { isAdminRequest } from "@/lib/auth";
import { deletePurchase, updatePurchase, updatePurchaseStatus } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export async function PUT(request: NextRequest, context: { params: { id: string } }) {
  if (!isAdminRequest(request)) return unauthorizedResponse();
  try {
    const body = await readJsonBody(request);
    const purchase = await updatePurchase(context.params.id, body);
    return NextResponse.json({ ok: true, purchase });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request: NextRequest, context: { params: { id: string } }) {
  if (!isAdminRequest(request)) return unauthorizedResponse();
  try {
    const body = (await readJsonBody(request)) as { action?: unknown };
    const result = await updatePurchaseStatus(context.params.id, body.action);
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest, context: { params: { id: string } }) {
  if (!isAdminRequest(request)) return unauthorizedResponse();
  try {
    await deletePurchase(context.params.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
