import { randomBytes } from "node:crypto";
import { put } from "@vercel/blob";
import { NextRequest, NextResponse } from "next/server";
import { errorResponse, unauthorizedResponse } from "@/lib/api-utils";
import { isAdminRequest } from "@/lib/auth";
import { StoreError } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};
const MAX_BYTES = 4 * 1024 * 1024;

export async function POST(request: NextRequest) {
  if (!isAdminRequest(request)) return unauthorizedResponse();
  try {
    const token = process.env.AZUL_MEDIA_READ_WRITE_TOKEN;
    if (!token) throw new StoreError("El almacenamiento de imágenes no está configurado.", 503);
    const form = await request.formData();
    const file = form.get("file");
    if (!file || typeof file === "string") throw new StoreError("Selecciona una imagen para subir.");
    const extension = ALLOWED_TYPES[file.type];
    if (!extension) throw new StoreError("Formato no permitido. Usa JPG, PNG, WebP o AVIF.");
    if (file.size > MAX_BYTES) throw new StoreError("La imagen supera el máximo permitido de 4 MB.");
    if (file.size === 0) throw new StoreError("La imagen está vacía.");
    const pathname = `productos/${Date.now()}-${randomBytes(5).toString("hex")}.${extension}`;
    const blob = await put(pathname, file, {
      access: "public",
      token,
      addRandomSuffix: false,
      allowOverwrite: false,
      contentType: file.type,
    });
    return NextResponse.json({ ok: true, url: blob.url });
  } catch (error) {
    return errorResponse(error);
  }
}
