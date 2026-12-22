import { NextRequest, NextResponse } from "next/server";
import { errorResponse, readJsonBody, unauthorizedResponse } from "@/lib/api-utils";
import { isAdminRequest } from "@/lib/auth";
import { deletePaymentAccount, updatePaymentAccount } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export async function PUT(request: NextRequest, context: { params: { id: string } }) {
  if (!isAdminRequest(request)) return unauthorizedResponse();
  try {
    const body = await readJsonBody(request);
    const account = await updatePaymentAccount(context.params.id, body);
    return NextResponse.json({ ok: true, account });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request: NextRequest, context: { params: { id: string } }) {
  if (!isAdminRequest(request)) return unauthorizedResponse();
  try {
    await deletePaymentAccount(context.params.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return errorResponse(error);
  }
}
