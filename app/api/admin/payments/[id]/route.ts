import { NextRequest, NextResponse } from "next/server";
import { errorResponse, unauthorizedResponse } from "@/lib/api-utils";
import { isAdminRequest } from "@/lib/auth";
import { deletePayment } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export async function DELETE(request: NextRequest, context: { params: { id: string } }) {
  if (!isAdminRequest(request)) return unauthorizedResponse();
  try {
    const order = await deletePayment(context.params.id);
    return NextResponse.json({ ok: true, order });
  } catch (error) {
    return errorResponse(error);
  }
}
