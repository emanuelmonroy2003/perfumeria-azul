import { NextRequest, NextResponse } from "next/server";
import { errorResponse, readJsonBody, unauthorizedResponse } from "@/lib/api-utils";
import { isAdminRequest } from "@/lib/auth";
import { createSubcategory } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export async function POST(request: NextRequest) {
  if (!isAdminRequest(request)) return unauthorizedResponse();
  try {
    const body = await readJsonBody(request);
    const subcategory = await createSubcategory(body);
    return NextResponse.json({ ok: true, subcategory }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
