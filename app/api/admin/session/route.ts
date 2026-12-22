import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest, isAuthConfigured } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

export async function GET(request: NextRequest) {
  return NextResponse.json(
    { authenticated: isAdminRequest(request), configured: isAuthConfigured() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
