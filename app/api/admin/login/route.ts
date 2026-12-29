import { NextRequest, NextResponse } from "next/server";
import { readJsonBody, errorResponse } from "@/lib/api-utils";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_TTL_SECONDS,
  createAdminSessionToken,
  isAuthConfigured,
  verifyAdminPassword,
} from "@/lib/auth";
import { getAdminUserPasswordHash, StoreError } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

type Attempt = { count: number; resetAt: number };
const attempts = new Map<string, Attempt>();
const MAX_ATTEMPTS = 8;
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
    if (!isAuthConfigured()) {
      throw new StoreError("El acceso administrativo aún no está configurado en el servidor.", 503);
    }
    const now = Date.now();
    const key = clientKey(request);
    const current = attempts.get(key);
    if (current && current.resetAt > now && current.count >= MAX_ATTEMPTS) {
      const wait = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
      return NextResponse.json(
        { error: `Demasiados intentos. Vuelve a intentar en ${wait} segundos.` },
        { status: 429, headers: { "Retry-After": String(wait) } },
      );
    }
    const body = (await readJsonBody(request)) as { username?: unknown; password?: unknown };
    const username = typeof body.username === "string" ? body.username : "";
    const userPasswordHash = await getAdminUserPasswordHash(
      username,
      process.env.ADMIN_USERNAME,
      process.env.ADMIN_PASSWORD_HASH,
    );
    if (!verifyAdminPassword(body.password, userPasswordHash)) {
      const next =
        current && current.resetAt > now
          ? { count: current.count + 1, resetAt: current.resetAt }
          : { count: 1, resetAt: now + WINDOW_MS };
      attempts.set(key, next);
      await new Promise((resolve) => setTimeout(resolve, 320));
      return NextResponse.json({ error: "El usuario o la contraseña no son correctos." }, { status: 401 });
    }
    attempts.delete(key);
    const token = createAdminSessionToken(now);
    if (!token) throw new StoreError("No se pudo iniciar la sesión administrativa.", 500);
    const response = NextResponse.json({ ok: true });
    const isHttps =
      request.nextUrl.protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
    response.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: ADMIN_SESSION_TTL_SECONDS,
    });
    return response;
  } catch (error) {
    return errorResponse(error);
  }
}
