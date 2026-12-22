import { NextRequest, NextResponse } from "next/server";
import { readJsonBody, errorResponse, unauthorizedResponse } from "@/lib/api-utils";
import { isAdminRequest } from "@/lib/auth";
import { getAdminData, saveSettings } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) return unauthorizedResponse();
  try {
    const data = await getAdminData();
    return NextResponse.json({ settings: data.settings }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request: NextRequest) {
  if (!isAdminRequest(request)) return unauthorizedResponse();
  try {
    const body = await readJsonBody(request);
    const settings = await saveSettings(body);
    return NextResponse.json({ ok: true, settings });
  } catch (error) {
    return errorResponse(error);
  }
}
