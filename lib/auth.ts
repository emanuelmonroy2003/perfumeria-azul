import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";

export const ADMIN_COOKIE_NAME = "azul_admin_session";
export const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 8;

function sessionSecret(): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET;
  return secret && secret.length >= 32 ? secret : null;
}

function passwordHash(): string | null {
  const hash = process.env.ADMIN_PASSWORD_HASH;
  return hash && hash.startsWith("scrypt:") ? hash : null;
}

function adminUsername(): string | null {
  const username = process.env.ADMIN_USERNAME?.trim();
  return username || null;
}

export function isAuthConfigured(): boolean {
  return Boolean(sessionSecret() && passwordHash() && adminUsername());
}

export function verifyAdminPassword(password: unknown): boolean {
  if (typeof password !== "string" || !password) return false;
  const stored = passwordHash();
  if (!stored) return false;
  const [, salt, expectedHex] = stored.split(":");
  if (!salt || !expectedHex) return false;
  try {
    const expected = Buffer.from(expectedHex, "hex");
    const actual = scryptSync(password, salt, expected.length);
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function verifyAdminCredentials(username: unknown, password: unknown): boolean {
  const expectedUsername = adminUsername();
  const usernameMatches =
    typeof username === "string" && Boolean(expectedUsername) && username.trim() === expectedUsername;
  const passwordMatches = verifyAdminPassword(password);
  return usernameMatches && passwordMatches;
}

function signPayload(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function createAdminSessionToken(now = Date.now()): string | null {
  const secret = sessionSecret();
  if (!secret) return null;
  const payload = Buffer.from(
    JSON.stringify({ sub: "admin", iat: now, exp: now + ADMIN_SESSION_TTL_SECONDS * 1000 }),
  ).toString("base64url");
  return `${payload}.${signPayload(payload, secret)}`;
}

export function verifyAdminSessionToken(token: string | undefined | null, now = Date.now()): boolean {
  const secret = sessionSecret();
  if (!secret || !token) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;
  const expected = signPayload(payload, secret);
  const givenBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (givenBuffer.length !== expectedBuffer.length || !timingSafeEqual(givenBuffer, expectedBuffer)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { sub?: string; exp?: number };
    return parsed.sub === "admin" && typeof parsed.exp === "number" && parsed.exp > now;
  } catch {
    return false;
  }
}

export function isAdminAuthenticated(): boolean {
  try {
    const token = cookies().get(ADMIN_COOKIE_NAME)?.value;
    return verifyAdminSessionToken(token);
  } catch {
    return false;
  }
}

export function isAdminRequest(request: NextRequest): boolean {
  return verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value);
}
