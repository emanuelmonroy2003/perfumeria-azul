import { randomBytes } from "node:crypto";
import { get, list, put } from "@vercel/blob";
import {
  defaultStoreSettings,
  familyFilters,
  formatPrice,
  products as seedProducts,
  type FamilyId,
  type Product,
  type ProductOption,
  type StoreSettings,
} from "@/lib/catalog";

const CATALOG_PATH = "data/catalog.json";
const SETTINGS_PATH = "data/settings.json";
const ORDERS_PREFIX = "orders/";
const FAMILY_IDS = familyFilters.map((item) => item.id).filter((id): id is FamilyId => id !== "todos");
const QUIZ_MOODS = ["luz", "floral", "calidez", "caracter", "regalo"] as const;
const MOMENTS = ["dia", "noche", "ambos"] as const;

export type OrderStatus = "pending" | "confirmed" | "delivered" | "cancelled";

export type OrderCustomer = {
  name: string;
  phone: string;
  city: string;
  address: string;
  notes: string;
};

export type OrderItem = {
  productId: string;
  optionId: string;
  productName: string;
  optionLabel: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

export type OrderRecord = {
  code: string;
  items: OrderItem[];
  customer: OrderCustomer;
  subtotal: number;
  total: number;
  currency: "COP";
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  confirmedAt?: string;
  deliveredAt?: string;
  cancelledAt?: string;
};

export type AdminData = {
  products: Product[];
  settings: StoreSettings;
  storageReady: boolean;
};

export type StorefrontData = {
  products: Product[];
  settings: StoreSettings;
};

export class StoreError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "StoreError";
    this.status = status;
  }
}

function dataToken(): string | undefined {
  return process.env.AZUL_DATA_READ_WRITE_TOKEN;
}

export function isDataStorageReady(): boolean {
  return Boolean(dataToken());
}

function normalizeWhatsApp(value: unknown, required = false): string {
  const digits = typeof value === "string" ? value.replace(/\D/g, "") : "";
  if (!digits) {
    if (required) throw new StoreError("El número de WhatsApp es obligatorio.");
    return "";
  }
  if (!/^\d{10,15}$/.test(digits)) {
    throw new StoreError("El número de WhatsApp debe tener entre 10 y 15 dígitos (ej. 573001234567).");
  }
  return digits;
}

function cleanString(value: unknown, label: string, min: number, max: number): string {
  if (typeof value !== "string") throw new StoreError(`El campo «${label}» es obligatorio.`);
  const cleaned = value.trim();
  if (cleaned.length < min) throw new StoreError(`El campo «${label}» debe tener al menos ${min} caracteres.`);
  if (cleaned.length > max) throw new StoreError(`El campo «${label}» no puede superar ${max} caracteres.`);
  return cleaned;
}

function optionalString(value: unknown, max: number): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") return undefined;
  const cleaned = value.trim();
  if (!cleaned) return undefined;
  if (cleaned.length > max) throw new StoreError(`Un texto opcional no puede superar ${max} caracteres.`);
  return cleaned;
}

function integerInRange(value: unknown, label: string, min: number, max: number): number {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isInteger(num) || num < min || num > max) {
    throw new StoreError(`El campo «${label}» debe ser un número entero entre ${min} y ${max}.`);
  }
  return num;
}

function isHexColor(value: unknown): value is string {
  return typeof value === "string" && /^#[0-9a-fA-F]{6}$/.test(value);
}

function cleanNoteList(value: unknown, label: string): string[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new StoreError(`La sección «${label}» debe incluir al menos un elemento.`);
  }
  if (value.length > 12) throw new StoreError(`La sección «${label}» admite hasta 12 elementos.`);
  return value.map((note, index) => cleanString(note, `${label} · elemento ${index + 1}`, 1, 120));
}

function cleanImageUrl(value: unknown, label: string): string {
  const url = cleanString(value, label, 1, 2000);
  if (url.startsWith("/") && !url.startsWith("//")) return url;
  if (url.startsWith("https://")) return url;
  throw new StoreError(`El campo «${label}» debe ser una ruta local o una URL HTTPS válida.`);
}

function cleanOption(raw: unknown, index: number): ProductOption {
  if (!raw || typeof raw !== "object") throw new StoreError(`La presentación ${index + 1} no es válida.`);
  const item = raw as Record<string, unknown>;
  const id = cleanString(item.id, `ID de presentación ${index + 1}`, 1, 40);
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) {
    throw new StoreError(`El ID de la presentación «${id}» solo puede usar letras, números, guiones o guion bajo.`);
  }
  return {
    id,
    label: cleanString(item.label, `Presentación ${index + 1}`, 1, 60),
    price: integerInRange(item.price, `Precio de la presentación ${index + 1}`, 0, 1000000000),
    stock: integerInRange(item.stock, `Stock de la presentación ${index + 1}`, 0, 1000000),
  };
}

export function validateProductPayload(raw: unknown, fallbackIndex = 0): Product {
  if (!raw || typeof raw !== "object") throw new StoreError("El producto no tiene un formato válido.");
  const item = raw as Record<string, unknown>;
  const id = cleanString(item.id, "ID del producto", 2, 64);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) {
    throw new StoreError("El ID del producto solo puede usar minúsculas, números y guiones.");
  }
  const family = cleanString(item.family, "Familia", 2, 30) as FamilyId;
  if (!FAMILY_IDS.includes(family)) throw new StoreError("La familia olfativa seleccionada no es válida.");
  const quizMood = cleanString(item.quizMood, "Preferencia del test", 2, 20);
  if (!QUIZ_MOODS.includes(quizMood as (typeof QUIZ_MOODS)[number])) {
    throw new StoreError("La preferencia del test olfativo no es válida.");
  }
  if (!Array.isArray(item.moments) || item.moments.length === 0) {
    throw new StoreError("Selecciona al menos un momento de uso.");
  }
  const moments = Array.from(new Set(item.moments)).filter((moment): moment is (typeof MOMENTS)[number] =>
    MOMENTS.includes(moment as (typeof MOMENTS)[number]),
  );
  if (!moments.length) throw new StoreError("Selecciona al menos un momento de uso válido.");
  if (!Array.isArray(item.options) || item.options.length === 0 || item.options.length > 20) {
    throw new StoreError("El producto debe tener entre 1 y 20 presentaciones.");
  }
  const options = item.options.map((option, index) => cleanOption(option, index));
  if (new Set(options.map((option) => option.id)).size !== options.length) {
    throw new StoreError("Los IDs de las presentaciones deben ser distintos.");
  }
  const notes = item.notes as Record<string, unknown> | undefined;
  if (!notes || typeof notes !== "object") throw new StoreError("La pirámide olfativa no es válida.");
  const tone = item.tone as Record<string, unknown> | undefined;
  if (!tone || typeof tone !== "object") throw new StoreError("La paleta visual del producto no es válida.");
  const background = tone.background;
  const accent = tone.accent;
  if (!isHexColor(background) || !isHexColor(accent)) {
    throw new StoreError("Los colores del producto deben estar en formato hexadecimal, por ejemplo #dfe9f4.");
  }
  const now = new Date().toISOString();
  const sortOrder =
    item.sortOrder === undefined || item.sortOrder === null
      ? fallbackIndex + 1
      : integerInRange(item.sortOrder, "Orden", 0, 100000);
  const result: Product = {
    id,
    name: cleanString(item.name, "Nombre", 2, 120),
    concentration: cleanString(item.concentration, "Concentración", 2, 100),
    family,
    olfactiveFamily: cleanString(item.olfactiveFamily, "Familia olfativa", 2, 120),
    tagline: cleanString(item.tagline, "Frase", 2, 170),
    description: cleanString(item.description, "Descripción", 10, 2500),
    notes: {
      top: cleanNoteList(notes.top, "Salida"),
      heart: cleanNoteList(notes.heart, "Corazón"),
      base: cleanNoteList(notes.base, "Fondo"),
    },
    options,
    image: cleanImageUrl(item.image, "Imagen"),
    imageAlt: cleanString(item.imageAlt, "Texto alternativo de la imagen", 2, 200),
    badge: optionalString(item.badge, 80),
    tone: { background, accent },
    intensity: integerInRange(item.intensity, "Intensidad", 1, 5) as Product["intensity"],
    longevity: integerInRange(item.longevity, "Duración", 1, 5) as Product["longevity"],
    trail: integerInRange(item.trail, "Estela", 1, 5) as Product["trail"],
    moments,
    quizMood: quizMood as Product["quizMood"],
    active: typeof item.active === "boolean" ? item.active : true,
    sortOrder,
    createdAt: typeof item.createdAt === "string" && item.createdAt ? item.createdAt : now,
    updatedAt: now,
  };
  return result;
}

export function validateCatalogPayload(raw: unknown): Product[] {
  if (!Array.isArray(raw) || raw.length > 300) {
    throw new StoreError("El catálogo debe ser una lista de hasta 300 productos.");
  }
  const products = raw.map((item, index) => validateProductPayload(item, index));
  if (new Set(products.map((product) => product.id)).size !== products.length) {
    throw new StoreError("Los IDs de los productos deben ser distintos.");
  }
  return products;
}

export function validateSettingsPayload(raw: unknown): StoreSettings {
  if (!raw || typeof raw !== "object") throw new StoreError("La configuración no tiene un formato válido.");
  const item = raw as Record<string, unknown>;
  let announcementRaw: unknown = item.announcement;
  if (typeof announcementRaw === "string") {
    try {
      announcementRaw = JSON.parse(announcementRaw);
    } catch {
      announcementRaw = null;
    }
  }
  if (!Array.isArray(announcementRaw) || announcementRaw.length !== 3) {
    throw new StoreError("La barra de anuncios debe tener exactamente tres mensajes.");
  }
  const announcement = announcementRaw.map((text, index) =>
    cleanString(text, `Mensaje de anuncio ${index + 1}`, 1, 120),
  ) as StoreSettings["announcement"];
  return {
    whatsappNumber: normalizeWhatsApp(item.whatsappNumber),
    announcement,
    updatedAt: new Date().toISOString(),
  };
}

async function readJson<T>(pathname: string): Promise<{ data: T; etag: string } | null> {
  const token = dataToken();
  if (!token) return null;
  const result = await get(pathname, { access: "private", token, useCache: false });
  if (!result) return null;
  const text = await new Response(result.stream).text();
  return { data: JSON.parse(text) as T, etag: result.blob.etag };
}

async function writeJson(pathname: string, body: unknown, allowOverwrite = true): Promise<void> {
  const token = dataToken();
  if (!token) throw new StoreError("El almacenamiento de datos aún no está configurado.", 503);
  await put(pathname, JSON.stringify(body, null, 2), {
    access: "private",
    token,
    addRandomSuffix: false,
    allowOverwrite,
    contentType: "application/json",
    cacheControlMaxAge: 60,
  });
}

function seedProductsForStorage(): Product[] {
  const now = new Date().toISOString();
  return seedProducts.map((product, index) => ({
    ...product,
    active: product.active !== false,
    sortOrder: product.sortOrder ?? index + 1,
    createdAt: product.createdAt ?? now,
    updatedAt: product.updatedAt ?? now,
  }));
}

function seedSettingsForStorage(): StoreSettings {
  let whatsappNumber = "";
  try {
    whatsappNumber = normalizeWhatsApp(process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "");
  } catch {
    whatsappNumber = "";
  }
  return {
    ...defaultStoreSettings,
    announcement: [...defaultStoreSettings.announcement] as StoreSettings["announcement"],
    whatsappNumber,
    updatedAt: new Date().toISOString(),
  };
}

type CatalogDocument = { version: 1; updatedAt: string; products: Product[] };
type SettingsDocument = StoreSettings & { version?: 1 };

function parseStoredCatalog(doc: unknown): Product[] {
  if (!doc || typeof doc !== "object") throw new StoreError("El catálogo almacenado no es válido.", 500);
  const rawProducts = (doc as { products?: unknown }).products;
  if (!Array.isArray(rawProducts)) throw new StoreError("El catálogo almacenado no es válido.", 500);
  return rawProducts.map((raw, index) => {
    if (!raw || typeof raw !== "object") throw new StoreError("Un producto almacenado no es válido.", 500);
    const item = raw as Product;
    return {
      ...item,
      active: item.active !== false,
      sortOrder: typeof item.sortOrder === "number" ? item.sortOrder : index + 1,
    };
  });
}

function parseStoredSettings(doc: unknown): StoreSettings {
  if (!doc || typeof doc !== "object") throw new StoreError("La configuración almacenada no es válida.", 500);
  const item = doc as Partial<StoreSettings>;
  const announcement =
    Array.isArray(item.announcement) && item.announcement.length === 3
      ? (item.announcement.map((value) => String(value)) as StoreSettings["announcement"])
      : ([...defaultStoreSettings.announcement] as StoreSettings["announcement"]);
  let whatsappNumber = "";
  try {
    whatsappNumber = normalizeWhatsApp(item.whatsappNumber || "");
  } catch {
    whatsappNumber = "";
  }
  return {
    whatsappNumber,
    announcement,
    updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : undefined,
  };
}

async function readCatalogDocument(): Promise<Product[] | null> {
  const result = await readJson<CatalogDocument>(CATALOG_PATH);
  if (!result) return null;
  return parseStoredCatalog(result.data);
}

async function readSettingsDocument(): Promise<StoreSettings | null> {
  const result = await readJson<SettingsDocument>(SETTINGS_PATH);
  if (!result) return null;
  return parseStoredSettings(result.data);
}

async function ensureSeedData(): Promise<{ products: Product[]; settings: StoreSettings }> {
  if (!dataToken()) return { products: seedProductsForStorage(), settings: seedSettingsForStorage() };
  let [products, settings] = await Promise.all([readCatalogDocument(), readSettingsDocument()]);
  if (!products) {
    products = seedProductsForStorage();
    const doc: CatalogDocument = { version: 1, updatedAt: new Date().toISOString(), products };
    await writeJson(CATALOG_PATH, doc, true);
  }
  if (!settings) {
    settings = seedSettingsForStorage();
    await writeJson(SETTINGS_PATH, { version: 1, ...settings }, true);
  }
  return { products, settings };
}

export async function getAdminData(): Promise<AdminData> {
  const { products, settings } = await ensureSeedData();
  return {
    products: [...products].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    settings,
    storageReady: isDataStorageReady(),
  };
}

export async function getStorefrontData(): Promise<StorefrontData> {
  const { products, settings } = await ensureSeedData();
  return {
    products: [...products]
      .filter((product) => product.active !== false)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    settings,
  };
}

export async function saveCatalog(raw: unknown): Promise<Product[]> {
  const products = validateCatalogPayload(raw);
  const doc: CatalogDocument = { version: 1, updatedAt: new Date().toISOString(), products };
  await writeJson(CATALOG_PATH, doc, true);
  return [...products].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

export async function saveSettings(raw: unknown): Promise<StoreSettings> {
  const settings = validateSettingsPayload(raw);
  await writeJson(SETTINGS_PATH, { version: 1, ...settings }, true);
  return settings;
}

export async function listOrders(): Promise<OrderRecord[]> {
  const token = dataToken();
  if (!token) return [];
  const paths: string[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < 20; page++) {
    const result = await list({ prefix: ORDERS_PREFIX, token, limit: 200, cursor });
    for (const blob of result.blobs) {
      if (blob.pathname.endsWith(".json")) paths.push(blob.pathname);
    }
    if (!result.hasMore || !result.cursor) break;
    cursor = result.cursor;
  }
  const orders: OrderRecord[] = [];
  for (let index = 0; index < paths.length; index += 8) {
    const batch = paths.slice(index, index + 8);
    const results = await Promise.all(
      batch.map(async (pathname) => {
        try {
          const result = await readJson<OrderRecord>(pathname);
          return result?.data ?? null;
        } catch {
          return null;
        }
      }),
    );
    for (const order of results) {
      if (order && typeof order === "object" && typeof order.code === "string") orders.push(order);
    }
  }
  return orders.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

function orderCode(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "2-digit",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  const suffix = randomBytes(2).toString("hex").toUpperCase();
  return `AZ-${get("year")}${get("month")}${get("day")}-${suffix}`;
}

function parseOrderCustomer(raw: unknown): OrderCustomer {
  if (!raw || typeof raw !== "object") throw new StoreError("Completa tus datos de entrega.");
  const item = raw as Record<string, unknown>;
  const name = cleanString(item.name, "Nombre completo", 2, 100);
  const phone = normalizeWhatsApp(item.phone, true);
  const city = cleanString(item.city, "Ciudad", 2, 80);
  const address = cleanString(item.address, "Dirección de entrega", 5, 250);
  const notes = optionalString(item.notes, 600) ?? "";
  return { name, phone, city, address, notes };
}

function buildOrderMessage(order: OrderRecord, storeName = "Perfumería Azul"): string {
  const itemLines = order.items
    .map(
      (item, index) =>
        `${index + 1}. ${item.productName} · ${item.optionLabel} · Cantidad: ${item.quantity} — ${formatPrice(
          item.lineTotal,
        )}`,
    )
    .join("\n");
  return [
    `Hola, ${storeName}. Quiero confirmar este pedido:`,
    "",
    `*Pedido:* ${order.code}`,
    "",
    "*Mis fragancias*",
    itemLines,
    "",
    `*Total:* ${formatPrice(order.total)}`,
    "",
    "*Datos de entrega*",
    `Nombre: ${order.customer.name}`,
    `WhatsApp: ${order.customer.phone}`,
    `Ciudad: ${order.customer.city}`,
    `Dirección: ${order.customer.address}`,
    order.customer.notes ? `Notas: ${order.customer.notes}` : "",
    "",
    "Quedo atento/a a la confirmación de disponibilidad, envío y medio de pago. Gracias.",
  ]
    .filter((line, index, all) => !(line === "" && all[index - 1] === ""))
    .join("\n");
}

export async function createOrderRecord(
  raw: unknown,
): Promise<{ order: OrderRecord; message: string; whatsappUrl: string }> {
  if (!dataToken()) throw new StoreError("El registro de pedidos aún no está habilitado.", 503);
  if (!raw || typeof raw !== "object") throw new StoreError("El pedido no tiene un formato válido.");
  const payload = raw as Record<string, unknown>;
  if (!Array.isArray(payload.items) || payload.items.length === 0 || payload.items.length > 50) {
    throw new StoreError("Tu bolsa está vacía o tiene demasiados productos.");
  }
  const customer = parseOrderCustomer(payload.customer);
  const requested = new Map<string, { productId: string; optionId: string; quantity: number }>();
  for (const rawItem of payload.items) {
    if (!rawItem || typeof rawItem !== "object") throw new StoreError("Uno de los productos del pedido no es válido.");
    const item = rawItem as Record<string, unknown>;
    const productId = cleanString(item.productId, "Producto", 1, 80);
    const optionId = cleanString(item.optionId, "Presentación", 1, 60);
    const quantity = integerInRange(item.quantity, "Cantidad", 1, 99);
    const key = `${productId}::${optionId}`;
    const current = requested.get(key);
    requested.set(key, {
      productId,
      optionId,
      quantity: (current?.quantity ?? 0) + quantity,
    });
  }

  const { products, settings } = await ensureSeedData();
  const items: OrderItem[] = [];
  for (const request of Array.from(requested.values())) {
    if (request.quantity > 99) throw new StoreError("Una de las cantidades supera el máximo permitido.");
    const product = products.find((candidate) => candidate.id === request.productId && candidate.active !== false);
    if (!product) throw new StoreError("Una de las fragancias ya no está disponible. Actualiza tu bolsa.");
    const option = product.options.find((candidate) => candidate.id === request.optionId);
    if (!option) throw new StoreError(`La presentación elegida de ${product.name} ya no está disponible.`);
    if (request.quantity > option.stock) {
      throw new StoreError(
        `No hay existencias suficientes de ${product.name} (${option.label}). Disponible: ${option.stock}.`,
      );
    }
    items.push({
      productId: product.id,
      optionId: option.id,
      productName: product.name,
      optionLabel: option.label,
      unitPrice: option.price,
      quantity: request.quantity,
      lineTotal: option.price * request.quantity,
    });
  }
  const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const now = new Date().toISOString();
  let created: OrderRecord | null = null;
  for (let attempt = 0; attempt < 6; attempt++) {
    const record: OrderRecord = {
      code: orderCode(),
      items,
      customer,
      subtotal,
      total: subtotal,
      currency: "COP",
      status: "pending",
      createdAt: now,
      updatedAt: now,
    };
    try {
      await writeJson(`${ORDERS_PREFIX}${record.code}.json`, record, false);
      created = record;
      break;
    } catch (error) {
      if (attempt === 5) throw error;
    }
  }
  if (!created) throw new StoreError("No pudimos generar tu código de pedido. Intenta nuevamente.", 500);
  const message = buildOrderMessage(created);
  const whatsappUrl = `https://wa.me/${settings.whatsappNumber}?text=${encodeURIComponent(message)}`;
  return { order: created, message, whatsappUrl };
}

async function readOrder(code: string): Promise<OrderRecord> {
  if (!/^AZ-\d{6}-[A-Z0-9]{4}$/.test(code)) throw new StoreError("Código de pedido no válido.");
  const token = dataToken();
  if (!token) throw new StoreError("El almacenamiento de pedidos no está configurado.", 503);
  const result = await readJson<OrderRecord>(`${ORDERS_PREFIX}${code}.json`);
  if (!result) throw new StoreError("No encontramos ese pedido.", 404);
  return result.data;
}

export async function updateOrderStatus(
  code: string,
  rawAction: unknown,
): Promise<{ order: OrderRecord; products: Product[] }> {
  const action = cleanString(rawAction, "Acción", 2, 30);
  if (!["confirm", "deliver", "cancel"].includes(action)) throw new StoreError("La acción solicitada no es válida.");
  const order = await readOrder(code);
  const { products } = await ensureSeedData();
  const now = new Date().toISOString();

  if (action === "confirm") {
    if (order.status !== "pending") throw new StoreError("Solo se pueden confirmar pedidos pendientes.");
    for (const item of order.items) {
      const product = products.find((candidate) => candidate.id === item.productId);
      const option = product?.options.find((candidate) => candidate.id === item.optionId);
      if (!product || !option) throw new StoreError(`El producto ${item.productName} ya no existe en el catálogo.`);
      if (option.stock < item.quantity) {
        throw new StoreError(`Stock insuficiente para ${item.productName} (${item.optionLabel}).`);
      }
    }
    const nextProducts = products.map((product) => ({
      ...product,
      options: product.options.map((option) => {
        const item = order.items.find((line) => line.productId === product.id && line.optionId === option.id);
        return item ? { ...option, stock: option.stock - item.quantity } : option;
      }),
    }));
    await saveCatalog(nextProducts);
    const nextOrder: OrderRecord = { ...order, status: "confirmed", confirmedAt: now, updatedAt: now };
    try {
      await writeJson(`${ORDERS_PREFIX}${order.code}.json`, nextOrder, true);
    } catch (error) {
      await saveCatalog(products).catch(() => undefined);
      throw error;
    }
    return { order: nextOrder, products: nextProducts };
  }

  if (action === "deliver") {
    if (order.status !== "confirmed") throw new StoreError("Solo se pueden entregar pedidos confirmados.");
    const nextOrder: OrderRecord = { ...order, status: "delivered", deliveredAt: now, updatedAt: now };
    await writeJson(`${ORDERS_PREFIX}${order.code}.json`, nextOrder, true);
    return { order: nextOrder, products };
  }

  if (order.status === "cancelled") throw new StoreError("El pedido ya está cancelado.");
  if (order.status === "delivered") throw new StoreError("Un pedido entregado no se puede cancelar desde el panel.");
  let nextProducts = products;
  if (order.status === "confirmed") {
    nextProducts = products.map((product) => ({
      ...product,
      options: product.options.map((option) => {
        const item = order.items.find((line) => line.productId === product.id && line.optionId === option.id);
        return item ? { ...option, stock: option.stock + item.quantity } : option;
      }),
    }));
    await saveCatalog(nextProducts);
  }
  const nextOrder: OrderRecord = { ...order, status: "cancelled", cancelledAt: now, updatedAt: now };
  try {
    await writeJson(`${ORDERS_PREFIX}${order.code}.json`, nextOrder, true);
  } catch (error) {
    if (order.status === "confirmed") await saveCatalog(products).catch(() => undefined);
    throw error;
  }
  return { order: nextOrder, products: nextProducts };
}
