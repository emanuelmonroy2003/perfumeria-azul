#!/usr/bin/env node
/**
 * Genera el valor para ADMIN_PASSWORD_HASH.
 *
 * Uso recomendado (sin dejar la contraseña en el historial):
 *   ADMIN_NEW_PASSWORD="una-contraseña-larga-y-única" pnpm admin:hash
 *
 * Si no se define ADMIN_NEW_PASSWORD, genera una contraseña aleatoria y la muestra
 * una sola vez en la terminal. Guárdala en tu gestor de contraseñas.
 */
import { randomBytes, scryptSync } from "node:crypto";

const generated = !process.env.ADMIN_NEW_PASSWORD;
const password = process.env.ADMIN_NEW_PASSWORD || randomBytes(18).toString("base64url");
if (password.length < 12) {
  console.error("La contraseña debe tener al menos 12 caracteres.");
  process.exit(1);
}
const salt = randomBytes(16).toString("hex");
const derived = scryptSync(password, salt, 64).toString("hex");
const hash = `scrypt:${salt}:${derived}`;

if (generated) {
  console.log("Contraseña generada (guárdala en un lugar seguro, no se volverá a mostrar):");
  console.log(password);
  console.log("");
}
console.log("Agrega este valor como ADMIN_PASSWORD_HASH en Vercel (Production, Preview, Development):");
console.log(hash);
