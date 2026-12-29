import { randomBytes } from "node:crypto";
import { BlobPreconditionFailedError, get, list, put } from "@vercel/blob";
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

const DATABASE_PATH = "data/database.json";
const LEGACY_CATALOG_PATH = "data/catalog.json";
const LEGACY_SETTINGS_PATH = "data/settings.json";
const LEGACY_ORDERS_PREFIX = "orders/";
const FAMILY_IDS = familyFilters.map((item) => item.id).filter((id): id is FamilyId => id !== "todos");
const QUIZ_MOODS = ["luz", "floral", "calidez", "caracter", "regalo"] as const;
const MOMENTS = ["dia", "noche", "ambos"] as const;
const MAX_WRITE_RETRIES = 8;

export type OrderStatus = "pending" | "confirmed" | "delivered" | "cancelled";
export type PaymentMethod = "efectivo" | "nequi" | "transferencia" | "tarjeta" | "otro";

export const PAYMENT_METHODS: PaymentMethod[] = ["efectivo", "nequi", "transferencia", "tarjeta", "otro"];
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  efectivo: "Efectivo",
  nequi: "Nequi",
  transferencia: "Transferencia",
  tarjeta: "Tarjeta",
  otro: "Otro",
};

export type OrderCustomer = {
  name: string;
  phone: string;
  identificationType: "cedula" | "nit";
  identificationNumber: string;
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
  unitCost?: number;
  quantity: number;
  lineTotal: number;
};

export type OrderRecord = {
  code: string;
  items: OrderItem[];
  customer: OrderCustomer;
  customerId: string | null;
  subtotal: number;
  discount: number;
  total: number;
  paidTotal: number;
  currency: "COP";
  status: OrderStatus;
  channel: "web" | "manual";
  createdAt: string;
  updatedAt: string;
  confirmedAt?: string;
  deliveredAt?: string;
  cancelledAt?: string;
};

export type Customer = {
  id: string;
  name: string;
  phone: string;
  document: string;
  documentType?: "cedula" | "nit";
  country: string;
  city: string;
  address: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type PaymentAccount = {
  id: string;
  name: string;
  method: PaymentMethod;
  detail: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PaymentRecord = {
  id: string;
  orderCode: string;
  customerId: string | null;
  amount: number;
  method: PaymentMethod;
  accountId: string | null;
  accountName: string | null;
  note: string;
  createdAt: string;
};

export type AdminUserRecord = {
  id: string;
  username: string;
  passwordHash: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type Subcategory = {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type PurchaseStatus = "draft" | "confirmed";

export type PurchaseItem = {
  productId: string;
  optionId: string;
  productName: string;
  optionLabel: string;
  quantity: number;
  unitCost: number;
  lineTotal: number;
  previousCost?: number | null;
};

export type Purchase = {
  id: string;
  number: string;
  supplier: string;
  invoiceNumber: string;
  purchasedAt: string;
  notes: string;
  items: PurchaseItem[];
  total: number;
  currency: "COP";
  status: PurchaseStatus;
  createdAt: string;
  updatedAt: string;
  confirmedAt?: string;
  revertedAt?: string;
};

type AzulDatabase = {
  version: 4;
  updatedAt: string;
  adminUsers: AdminUserRecord[];
  products: Product[];
  settings: StoreSettings;
  customers: Customer[];
  orders: OrderRecord[];
  payments: PaymentRecord[];
  paymentAccounts: PaymentAccount[];
  categories: Category[];
  subcategories: Subcategory[];
  purchases: Purchase[];
};

export type AdminData = {
  products: Product[];
  settings: StoreSettings;
  orders: OrderRecord[];
  customers: Customer[];
  payments: PaymentRecord[];
  paymentAccounts: PaymentAccount[];
  categories: Category[];
  subcategories: Subcategory[];
  purchases: Purchase[];
  storageReady: boolean;
};

export type StorefrontData = {
  products: Product[];
  settings: StoreSettings;
  categories: Category[];
  subcategories: Subcategory[];
};

export type ReportAging = {
  d0_15: number;
  d16_30: number;
  d31_60: number;
  d60: number;
  c0_15: number;
  c16_30: number;
  c31_60: number;
  c60: number;
};

export type ReportDetail = {
  from: string;
  to: string;
  generatedAt: string;
  ordersCount: number;
  salesTotal: number;
  discounts: number;
  cogs: number;
  grossProfit: number;
  marginPct: number | null;
  averageTicket: number;
  itemsWithoutCost: number;
  paymentsCount: number;
  paymentsTotal: number;
  payments: Array<{ method: PaymentMethod; label: string; count: number; total: number }>;
  paymentsByAccount: Array<{ method: PaymentMethod; account: string; count: number; total: number }>;
  paymentsList: Array<{
    id: string;
    createdAt: string;
    code: string;
    customerName: string;
    method: PaymentMethod;
    account: string;
    amount: number;
    note: string;
  }>;
  channels: Array<{ channel: "web" | "manual"; label: string; count: number; total: number }>;
  topProducts: Array<{
    productId: string;
    productName: string;
    qty: number;
    revenue: number;
    cost: number;
    profit: number;
    costComplete: boolean;
  }>;
  receivableTotal: number;
  receivableCount: number;
  aging: ReportAging;
  debtors: Array<{
    code: string;
    customerName: string;
    customerPhone: string;
    total: number;
    paidTotal: number;
    balance: number;
    days: number;
    confirmedAt: string;
  }>;
  newCustomersCount: number;
  inventoryUnits: number;
  inventoryProducts: number;
  inventoryValue: number;
  lowStock: number;
  productsWithoutCost: number;
  purchasesCount: number;
  purchasesTotal: number;
  purchasesBySupplier: Array<{ supplier: string; count: number; total: number }>;
  purchasesList: Array<{
    id: string;
    number: string;
    supplier: string;
    purchasedAt: string;
    confirmedAt: string | null;
    total: number;
    itemsCount: number;
    note: string;
  }>;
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

function newId(prefix: string, bytes = 5): string {
  return `${prefix}-${randomBytes(bytes).toString("hex")}`;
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
  const option: ProductOption = {
    id,
    label: cleanString(item.label, `Presentación ${index + 1}`, 1, 60),
    price: integerInRange(item.price, `Precio de la presentación ${index + 1}`, 0, 1000000000),
    stock: integerInRange(item.stock, `Stock de la presentación ${index + 1}`, 0, 1000000),
  };
  if (item.cost !== undefined && item.cost !== null && item.cost !== "") {
    option.cost = integerInRange(item.cost, `Costo de la presentación ${index + 1}`, 0, 1000000000);
  }
  return option;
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
  return {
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
    categoryId: optionalString(item.categoryId, 80) ?? null,
    subcategoryId: optionalString(item.subcategoryId, 80) ?? null,
    active: typeof item.active === "boolean" ? item.active : true,
    sortOrder,
    createdAt: typeof item.createdAt === "string" && item.createdAt ? item.createdAt : now,
    updatedAt: now,
  };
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

function validateCustomerInput(raw: unknown): Omit<Customer, "id" | "createdAt" | "updatedAt"> {
  if (!raw || typeof raw !== "object") throw new StoreError("Los datos del cliente no son válidos.");
  const item = raw as Record<string, unknown>;
  return {
    name: cleanString(item.name, "Nombre del cliente", 2, 100),
    phone: normalizeWhatsApp(item.phone, true),
    document: optionalString(item.document, 40) ?? "",
    country: optionalString(item.country, 70) ?? "",
    city: optionalString(item.city, 80) ?? "",
    address: optionalString(item.address, 250) ?? "",
    notes: optionalString(item.notes, 700) ?? "",
  };
}

function validateAccountInput(raw: unknown): Omit<PaymentAccount, "id" | "createdAt" | "updatedAt"> {
  if (!raw || typeof raw !== "object") throw new StoreError("Los datos de la cuenta de cobro no son válidos.");
  const item = raw as Record<string, unknown>;
  const method = cleanString(item.method, "Método", 2, 30) as PaymentMethod;
  if (!PAYMENT_METHODS.includes(method)) throw new StoreError("El método de pago no es válido.");
  return {
    name: cleanString(item.name, "Nombre de la cuenta", 2, 70),
    method,
    detail: optionalString(item.detail, 140) ?? "",
    active: typeof item.active === "boolean" ? item.active : true,
  };
}

function slugifyName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

function cleanSlug(value: unknown, name: string): string {
  const candidate = typeof value === "string" && value.trim() ? value.trim().toLowerCase() : slugifyName(name);
  if (candidate.length < 1 || candidate.length > 70 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(candidate)) {
    throw new StoreError("El slug solo admite minúsculas, números y guiones (máximo 70 caracteres).");
  }
  return candidate;
}

function optionalSortOrder(value: unknown): number {
  if (value === undefined || value === null || value === "") return 0;
  return integerInRange(value, "Orden", 0, 100000);
}

function validateCategoryInput(raw: unknown): Omit<Category, "id" | "createdAt" | "updatedAt"> {
  if (!raw || typeof raw !== "object") throw new StoreError("Los datos de la categoría no son válidos.");
  const item = raw as Record<string, unknown>;
  const name = cleanString(item.name, "Nombre de la categoría", 2, 70);
  return {
    name,
    slug: cleanSlug(item.slug, name),
    description: optionalString(item.description, 260) ?? "",
    sortOrder: optionalSortOrder(item.sortOrder),
  };
}

function validateSubcategoryInput(raw: unknown): Omit<Subcategory, "id" | "createdAt" | "updatedAt"> {
  if (!raw || typeof raw !== "object") throw new StoreError("Los datos de la subcategoría no son válidos.");
  const item = raw as Record<string, unknown>;
  const name = cleanString(item.name, "Nombre de la subcategoría", 2, 70);
  return {
    categoryId: cleanString(item.categoryId, "Categoría", 1, 80),
    name,
    slug: cleanSlug(item.slug, name),
    description: optionalString(item.description, 260) ?? "",
    sortOrder: optionalSortOrder(item.sortOrder),
  };
}

type PurchaseItemInput = {
  productId: string;
  optionId: string;
  quantity: number;
  unitCost: number;
};

type PurchaseInput = {
  supplier: string;
  invoiceNumber: string;
  purchasedAt: string;
  notes: string;
  items: PurchaseItemInput[];
};

function todayBogota(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function parsePurchaseInput(raw: unknown): PurchaseInput {
  if (!raw || typeof raw !== "object") throw new StoreError("Los datos de la compra no son válidos.");
  const item = raw as Record<string, unknown>;
  const purchasedAt = typeof item.purchasedAt === "string" && item.purchasedAt.trim() ? item.purchasedAt.trim() : todayBogota();
  if (!validDateString(purchasedAt)) throw new StoreError("La fecha de compra no es válida.");
  if (!Array.isArray(item.items) || item.items.length === 0 || item.items.length > 100) {
    throw new StoreError("La compra debe incluir entre 1 y 100 líneas.");
  }
  const grouped = new Map<string, PurchaseItemInput>();
  for (const rawLine of item.items) {
    if (!rawLine || typeof rawLine !== "object") throw new StoreError("Una de las líneas de compra no es válida.");
    const line = rawLine as Record<string, unknown>;
    const productId = cleanString(line.productId, "Producto de la compra", 1, 80);
    const optionId = cleanString(line.optionId, "Presentación de la compra", 1, 60);
    const quantity = integerInRange(line.quantity, "Cantidad de la compra", 1, 1000000);
    const unitCost = integerInRange(line.unitCost, "Costo unitario", 0, 1000000000);
    if (!Number.isSafeInteger(quantity * unitCost)) throw new StoreError("El valor de una línea es demasiado grande.");
    const key = `${productId}::${optionId}`;
    const existing = grouped.get(key);
    if (existing) {
      if (existing.unitCost !== unitCost) {
        throw new StoreError("Una misma presentación no puede tener dos costos distintos en la misma compra.");
      }
      const nextQuantity = existing.quantity + quantity;
      if (nextQuantity > 1000000) throw new StoreError("La cantidad de una presentación supera el máximo permitido.");
      existing.quantity = nextQuantity;
    } else {
      grouped.set(key, { productId, optionId, quantity, unitCost });
    }
  }
  return {
    supplier: cleanString(item.supplier, "Proveedor", 2, 120),
    invoiceNumber: optionalString(item.invoiceNumber, 60) ?? "",
    purchasedAt,
    notes: optionalString(item.notes, 700) ?? "",
    items: Array.from(grouped.values()),
  };
}

function parsePaymentMethod(value: unknown): PaymentMethod {
  const method = cleanString(value, "Método de pago", 2, 30) as PaymentMethod;
  if (!PAYMENT_METHODS.includes(method)) throw new StoreError("El método de pago no es válido.");
  return method;
}

async function readJson<T>(pathname: string): Promise<{ data: T; etag: string } | null> {
  const token = dataToken();
  if (!token) return null;
  const result = await get(pathname, { access: "private", token, useCache: false });
  if (!result) return null;
  const text = await new Response(result.stream).text();
  // Vercel Blob devuelve el ETag débil (W/"…") en GET; las escrituras
  // condicionales (ifMatch) requieren el ETag fuerte para comparar.
  return { data: JSON.parse(text) as T, etag: result.blob.etag.replace(/^W\//, "") };
}

async function writeJson(pathname: string, body: unknown, ifMatch?: string): Promise<void> {
  const token = dataToken();
  if (!token) throw new StoreError("El almacenamiento de datos aún no está configurado.", 503);
  const options: Parameters<typeof put>[2] = {
    access: "private",
    token,
    addRandomSuffix: false,
    allowOverwrite: Boolean(ifMatch),
    contentType: "application/json",
    cacheControlMaxAge: 60,
  };
  if (ifMatch) options.ifMatch = ifMatch;
  await put(pathname, JSON.stringify(body, null, 2), options);
}

function isConflict(error: unknown): boolean {
  if (error instanceof BlobPreconditionFailedError) return true;
  const candidate = error as { name?: string; message?: string; statusCode?: number } | null;
  const text = `${candidate?.name ?? ""} ${candidate?.message ?? ""}`.toLowerCase();
  return (
    candidate?.statusCode === 412 ||
    candidate?.statusCode === 409 ||
    text.includes("precondition") ||
    text.includes("already exists") ||
    text.includes("allowoverwrite")
  );
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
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

function seedCategoryData(): { categories: Category[]; subcategories: Subcategory[] } {
  const now = new Date().toISOString();
  const categories: Category[] = [
    {
      id: "perfumeria",
      name: "Perfumería",
      slug: "perfumeria",
      description: "Fragancias y creación de autor.",
      sortOrder: 1,
      createdAt: now,
      updatedAt: now,
    },
  ];
  const subcategories: Subcategory[] = familyFilters
    .filter((filter): filter is { id: FamilyId; label: string } => filter.id !== "todos")
    .map((filter, index) => ({
      id: `olf-${filter.id}`,
      categoryId: "perfumeria",
      name: filter.label,
      slug: filter.id,
      description: "",
      sortOrder: index + 1,
      createdAt: now,
      updatedAt: now,
    }));
  return { categories, subcategories };
}

function assignDefaultCategories(products: Product[], subcategories: Subcategory[]): Product[] {
  return products.map((product) => {
    if (product.categoryId || product.subcategoryId) return product;
    const subcategory = subcategories.find((item) => item.id === `olf-${product.family}`);
    return {
      ...product,
      categoryId: subcategory?.categoryId ?? null,
      subcategoryId: subcategory?.id ?? null,
    };
  });
}

function seedDatabase(): AzulDatabase {
  const seeded = seedCategoryData();
  return {
    version: 4,
    updatedAt: new Date().toISOString(),
    adminUsers: [],
    products: assignDefaultCategories(seedProductsForStorage(), seeded.subcategories),
    settings: seedSettingsForStorage(),
    customers: [],
    orders: [],
    payments: [],
    paymentAccounts: [],
    categories: seeded.categories,
    subcategories: seeded.subcategories,
    purchases: [],
  };
}

function sortProducts(products: Product[]): Product[] {
  return [...products].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

function sortCategories(categories: Category[]): Category[] {
  return [...categories].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name, "es"));
}

function sortSubcategories(subcategories: Subcategory[]): Subcategory[] {
  return [...subcategories].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.name.localeCompare(b.name, "es"));
}

function normalizeOrder(raw: Partial<OrderRecord> & { code: string; items: OrderItem[]; customer: OrderCustomer; total: number }): OrderRecord {
  const now = new Date().toISOString();
  return {
    code: raw.code,
    items: raw.items.map((item) => ({ ...item })),
    customer: {
      ...raw.customer,
      identificationType: raw.customer.identificationType === "nit" ? "nit" : "cedula",
      identificationNumber: typeof raw.customer.identificationNumber === "string" ? raw.customer.identificationNumber : "",
    },
    customerId: raw.customerId ?? null,
    subtotal: typeof raw.subtotal === "number" ? raw.subtotal : raw.total,
    discount: typeof raw.discount === "number" ? raw.discount : 0,
    total: raw.total,
    paidTotal: typeof raw.paidTotal === "number" ? raw.paidTotal : 0,
    currency: "COP",
    status: raw.status ?? "pending",
    channel: raw.channel === "manual" ? "manual" : "web",
    createdAt: raw.createdAt ?? now,
    updatedAt: raw.updatedAt ?? raw.createdAt ?? now,
    confirmedAt: raw.confirmedAt,
    deliveredAt: raw.deliveredAt,
    cancelledAt: raw.cancelledAt,
  };
}

function normalizeDatabase(raw: unknown): AzulDatabase {
  if (!raw || typeof raw !== "object") return seedDatabase();
  const value = raw as Partial<AzulDatabase>;
  const hasCategoryModel = Array.isArray(value.categories) && Array.isArray(value.subcategories);
  const seededCategories = hasCategoryModel ? null : seedCategoryData();
  const categories = hasCategoryModel ? (value.categories as Category[]) : seededCategories!.categories;
  const subcategories = hasCategoryModel ? (value.subcategories as Subcategory[]) : seededCategories!.subcategories;
  const incomingProducts = Array.isArray(value.products) ? sortProducts(value.products) : seedProductsForStorage();
  const productsWithCategories = hasCategoryModel
    ? incomingProducts
    : assignDefaultCategories(incomingProducts, subcategories);
  return {
    version: 4,
    updatedAt: typeof value.updatedAt === "string" ? value.updatedAt : new Date().toISOString(),
    adminUsers: Array.isArray(value.adminUsers)
      ? value.adminUsers.filter((user): user is AdminUserRecord => {
          return Boolean(
            user &&
              typeof user.id === "string" &&
              typeof user.username === "string" &&
              typeof user.passwordHash === "string" &&
              typeof user.active === "boolean" &&
              typeof user.createdAt === "string" &&
              typeof user.updatedAt === "string",
          );
        })
      : [],
    products: productsWithCategories.map((product) => ({
      ...product,
      categoryId: product.categoryId ?? null,
      subcategoryId: product.subcategoryId ?? null,
    })),
    settings: value.settings && typeof value.settings === "object"
      ? {
          whatsappNumber: String(value.settings.whatsappNumber || ""),
          announcement: Array.isArray(value.settings.announcement) && value.settings.announcement.length === 3
            ? (value.settings.announcement.map((item) => String(item)) as StoreSettings["announcement"])
            : ([...defaultStoreSettings.announcement] as StoreSettings["announcement"]),
          updatedAt: value.settings.updatedAt,
        }
      : seedSettingsForStorage(),
    customers: Array.isArray(value.customers) ? value.customers : [],
    orders: Array.isArray(value.orders) ? value.orders.map((order) => normalizeOrder(order)) : [],
    payments: Array.isArray(value.payments) ? value.payments : [],
    paymentAccounts: Array.isArray(value.paymentAccounts) ? value.paymentAccounts : [],
    categories: sortCategories(categories),
    subcategories: sortSubcategories(subcategories),
    purchases: Array.isArray(value.purchases) ? value.purchases : [],
  };
}

type LegacyOrder = Omit<OrderRecord, "customerId" | "paidTotal" | "discount" | "subtotal" | "channel"> &
  Partial<Pick<OrderRecord, "customerId" | "paidTotal" | "discount" | "subtotal" | "channel">>;

async function migrateLegacyData(): Promise<AzulDatabase> {
  const legacyCatalog = await readJson<{ products?: Product[] }>(LEGACY_CATALOG_PATH);
  const legacySettings = await readJson<Partial<StoreSettings>>(LEGACY_SETTINGS_PATH);
  const products = legacyCatalog?.data?.products ? sortProducts(legacyCatalog.data.products) : seedProductsForStorage();
  const settings = legacySettings?.data
    ? {
        whatsappNumber: normalizeWhatsApp(legacySettings.data.whatsappNumber || ""),
        announcement:
          Array.isArray(legacySettings.data.announcement) && legacySettings.data.announcement.length === 3
            ? (legacySettings.data.announcement.map((item) => String(item)) as StoreSettings["announcement"])
            : ([...defaultStoreSettings.announcement] as StoreSettings["announcement"]),
        updatedAt: legacySettings.data.updatedAt,
      }
    : seedSettingsForStorage();
  const legacyOrders: LegacyOrder[] = [];
  const token = dataToken();
  if (token) {
    let cursor: string | undefined;
    for (let page = 0; page < 20; page++) {
      const result = await list({ prefix: LEGACY_ORDERS_PREFIX, token, limit: 200, cursor });
      for (const blob of result.blobs) {
        if (!blob.pathname.endsWith(".json")) continue;
        const entry = await readJson<LegacyOrder>(blob.pathname).catch(() => null);
        if (entry?.data?.code) legacyOrders.push(entry.data);
      }
      if (!result.hasMore || !result.cursor) break;
      cursor = result.cursor;
    }
  }
  const customers: Customer[] = [];
  const byPhone = new Map<string, Customer>();
  const normalizedOrders: OrderRecord[] = [];
  for (const raw of legacyOrders) {
    const order = normalizeOrder(raw);
    if (order.customer?.phone) {
      let customer = byPhone.get(order.customer.phone);
      if (!customer) {
        customer = {
          id: newId("cus"),
          name: order.customer.name,
          phone: order.customer.phone,
          document: "",
          country: "Colombia",
          city: order.customer.city,
          address: order.customer.address,
          notes: "",
          createdAt: order.createdAt,
          updatedAt: order.createdAt,
        };
        customers.push(customer);
        byPhone.set(order.customer.phone, customer);
      }
      order.customerId = customer.id;
    }
    normalizedOrders.push(order);
  }
  const seededCategories = seedCategoryData();
  return {
    version: 4,
    updatedAt: new Date().toISOString(),
    adminUsers: [],
    products: assignDefaultCategories(products, seededCategories.subcategories),
    settings,
    customers,
    orders: normalizedOrders,
    payments: [],
    paymentAccounts: [],
    categories: seededCategories.categories,
    subcategories: seededCategories.subcategories,
    purchases: [],
  };
}

async function loadDatabase(): Promise<{ db: AzulDatabase; etag: string | null; storage: boolean }> {
  if (!dataToken()) return { db: seedDatabase(), etag: null, storage: false };
  const existing = await readJson<AzulDatabase>(DATABASE_PATH);
  if (existing) return { db: normalizeDatabase(existing.data), etag: existing.etag, storage: true };
  const migrated = await migrateLegacyData();
  try {
    await writeJson(DATABASE_PATH, migrated);
    const saved = await readJson<AzulDatabase>(DATABASE_PATH);
    return { db: normalizeDatabase(saved?.data ?? migrated), etag: saved?.etag ?? null, storage: true };
  } catch (error) {
    if (isConflict(error)) {
      const again = await readJson<AzulDatabase>(DATABASE_PATH);
      if (again) return { db: normalizeDatabase(again.data), etag: again.etag, storage: true };
    }
    throw error;
  }
}

async function mutateDatabase<T>(mutator: (db: AzulDatabase) => T | Promise<T>): Promise<{ db: AzulDatabase; result: T }> {
  if (!dataToken()) throw new StoreError("El almacenamiento de datos aún no está configurado.", 503);
  for (let attempt = 0; attempt < MAX_WRITE_RETRIES; attempt++) {
    const { db, etag } = await loadDatabase();
    const draft = structuredClone(db);
    const result = await mutator(draft);
    draft.updatedAt = new Date().toISOString();
    try {
      await writeJson(DATABASE_PATH, draft, etag ?? undefined);
      return { db: draft, result };
    } catch (error) {
      if (isConflict(error)) {
        await delay(20 + attempt * 30);
        continue;
      }
      throw error;
    }
  }
  throw new StoreError("La tienda está recibiendo varias operaciones al mismo tiempo. Intenta nuevamente.", 409);
}

export async function getAdminUserPasswordHash(
  username: string,
  bootstrapUsername?: string,
  bootstrapPasswordHash?: string,
): Promise<string | null> {
  const normalizedUsername = username.trim().toLocaleLowerCase("es");
  if (!normalizedUsername) return null;

  let loaded = await loadDatabase();
  if (!loaded.storage) throw new StoreError("El almacenamiento de usuarios no está configurado.", 503);

  if (
    loaded.db.adminUsers.length === 0 &&
    bootstrapUsername?.trim() &&
    bootstrapPasswordHash &&
    /^scrypt:[a-f0-9]{32}:[a-f0-9]{128}$/i.test(bootstrapPasswordHash)
  ) {
    const now = new Date().toISOString();
    await mutateDatabase((db) => {
      if (db.adminUsers.length === 0) {
        db.adminUsers.push({
          id: newId("adm"),
          username: bootstrapUsername.trim(),
          passwordHash: bootstrapPasswordHash,
          active: true,
          createdAt: now,
          updatedAt: now,
        });
      }
    });
    loaded = await loadDatabase();
  }

  if (loaded.db.adminUsers.length === 0) {
    throw new StoreError(
      "Aún no hay un usuario administrador. Configura ADMIN_USERNAME y ADMIN_PASSWORD_HASH para crear la primera cuenta.",
      503,
    );
  }

  return loaded.db.adminUsers.find(
    (user) => user.active && user.username.trim().toLocaleLowerCase("es") === normalizedUsername,
  )?.passwordHash ?? null;
}

export async function getAdminData(): Promise<AdminData> {
  const { db, storage } = await loadDatabase();
  return {
    products: sortProducts(db.products),
    settings: db.settings,
    orders: [...db.orders].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
    customers: [...db.customers].sort((a, b) => a.name.localeCompare(b.name, "es")),
    payments: [...db.payments].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
    paymentAccounts: [...db.paymentAccounts].sort((a, b) => a.name.localeCompare(b.name, "es")),
    categories: sortCategories(db.categories),
    subcategories: sortSubcategories(db.subcategories),
    purchases: [...db.purchases].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
    storageReady: storage,
  };
}

export async function getStorefrontData(): Promise<StorefrontData> {
  const { db } = await loadDatabase();
  return {
    products: sortProducts(db.products).filter((product) => product.active !== false),
    settings: db.settings,
    categories: sortCategories(db.categories),
    subcategories: sortSubcategories(db.subcategories),
  };
}

export async function saveCatalog(raw: unknown): Promise<Product[]> {
  const products = sortProducts(validateCatalogPayload(raw));
  const { result } = await mutateDatabase((db) => {
    const categoryIds = new Set(db.categories.map((category) => category.id));
    for (const product of products) {
      if (product.categoryId && !categoryIds.has(product.categoryId)) {
        throw new StoreError(`La categoría de «${product.name}» ya no existe. Elige otra o déjala sin categoría.`);
      }
      if (product.subcategoryId) {
        const subcategory = db.subcategories.find((item) => item.id === product.subcategoryId);
        if (!subcategory) {
          throw new StoreError(`La subcategoría de «${product.name}» ya no existe. Elige otra o déjala sin subcategoría.`);
        }
        if (subcategory.categoryId !== product.categoryId) {
          throw new StoreError(`La subcategoría de «${product.name}» no pertenece a la categoría seleccionada.`);
        }
      }
    }
    db.products = products;
    return products;
  });
  return result;
}

export async function saveSettings(raw: unknown): Promise<StoreSettings> {
  const settings = validateSettingsPayload(raw);
  await mutateDatabase((db) => {
    db.settings = settings;
  });
  return settings;
}

export async function listOrders(): Promise<OrderRecord[]> {
  const { db } = await loadDatabase();
  return [...db.orders].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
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
  const identificationType = item.identificationType === "nit" ? "nit" : item.identificationType === "cedula" ? "cedula" : null;
  if (!identificationType) throw new StoreError("Selecciona cédula o NIT como tipo de identificación.");
  const identificationNumber = typeof item.identificationNumber === "string" ? item.identificationNumber.replace(/\D/g, "") : "";
  if (!/^\d{5,15}$/.test(identificationNumber)) {
    throw new StoreError("Escribe un número de cédula o NIT válido (entre 5 y 15 dígitos).");
  }
  const city = cleanString(item.city, "Ciudad", 2, 80);
  const address = cleanString(item.address, "Dirección de entrega", 5, 250);
  const notes = optionalString(item.notes, 600) ?? "";
  return { name, phone, identificationType, identificationNumber, city, address, notes };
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
    `${order.customer.identificationType === "nit" ? "NIT" : "Cédula"}: ${order.customer.identificationNumber}`,
    `Ciudad: ${order.customer.city}`,
    `Dirección: ${order.customer.address}`,
    order.customer.notes ? `Notas: ${order.customer.notes}` : "",
    "",
    "Quedo atento/a a la confirmación de disponibilidad, envío y medio de pago. Gracias.",
  ]
    .filter((line, index, all) => !(line === "" && all[index - 1] === ""))
    .join("\n");
}

function upsertCustomerForOrder(db: AzulDatabase, order: OrderRecord, now: string): Customer {
  let customer = db.customers.find((item) => item.phone === order.customer.phone);
  if (!customer) {
    customer = {
      id: newId("cus"),
      name: order.customer.name,
      phone: order.customer.phone,
      document: order.customer.identificationNumber,
      documentType: order.customer.identificationType,
      country: "Colombia",
      city: order.customer.city,
      address: order.customer.address,
      notes: "",
      createdAt: now,
      updatedAt: now,
    };
    db.customers.push(customer);
  } else {
    customer.name = order.customer.name || customer.name;
    customer.document = order.customer.identificationNumber;
    customer.documentType = order.customer.identificationType;
    customer.city = order.customer.city || customer.city;
    customer.address = order.customer.address || customer.address;
    customer.updatedAt = now;
  }
  return customer;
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
    requested.set(key, { productId, optionId, quantity: (current?.quantity ?? 0) + quantity });
  }
  const { db, result } = await mutateDatabase((draft) => {
    const items: OrderItem[] = [];
    for (const request of Array.from(requested.values())) {
      if (request.quantity > 99) throw new StoreError("Una de las cantidades supera el máximo permitido.");
      const product = draft.products.find((candidate) => candidate.id === request.productId && candidate.active !== false);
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
        unitCost: option.cost,
        quantity: request.quantity,
        lineTotal: option.price * request.quantity,
      });
    }
    const subtotal = items.reduce((sum, item) => sum + item.lineTotal, 0);
    const now = new Date().toISOString();
    let code = "";
    for (let attempt = 0; attempt < 30; attempt++) {
      code = orderCode();
      if (!draft.orders.some((order) => order.code === code)) break;
      code = "";
    }
    if (!code) throw new StoreError("No pudimos generar tu código de pedido. Intenta nuevamente.", 500);
    const order: OrderRecord = {
      code,
      items,
      customer,
      customerId: null,
      subtotal,
      discount: 0,
      total: subtotal,
      paidTotal: 0,
      currency: "COP",
      status: "pending",
      channel: "web",
      createdAt: now,
      updatedAt: now,
    };
    const record = upsertCustomerForOrder(draft, order, now);
    order.customerId = record.id;
    draft.orders.push(order);
    const message = buildOrderMessage(order);
    return { order, message, whatsappUrl: `https://wa.me/${draft.settings.whatsappNumber}?text=${encodeURIComponent(message)}` };
  });
  void db;
  return result;
}

export function balanceOf(order: OrderRecord): number {
  return Math.max(0, order.total - (order.paidTotal || 0));
}

export async function updateOrderStatus(
  code: string,
  rawAction: unknown,
): Promise<{ order: OrderRecord; products: Product[] }> {
  const action = cleanString(rawAction, "Acción", 2, 30);
  if (!["confirm", "deliver", "cancel"].includes(action)) throw new StoreError("La acción solicitada no es válida.");
  const { result } = await mutateDatabase((db) => {
    const order = db.orders.find((candidate) => candidate.code === code);
    if (!order) throw new StoreError("No encontramos ese pedido.", 404);
    const now = new Date().toISOString();
    if (action === "confirm") {
      if (order.status !== "pending") throw new StoreError("Solo se pueden confirmar pedidos pendientes.");
      for (const item of order.items) {
        const product = db.products.find((candidate) => candidate.id === item.productId);
        const option = product?.options.find((candidate) => candidate.id === item.optionId);
        if (!product || !option) throw new StoreError(`El producto ${item.productName} ya no existe en el catálogo.`);
        if (option.stock < item.quantity) {
          throw new StoreError(`Stock insuficiente para ${item.productName} (${item.optionLabel}).`);
        }
      }
      for (const product of db.products) {
        for (const option of product.options) {
          const item = order.items.find((line) => line.productId === product.id && line.optionId === option.id);
          if (item) option.stock -= item.quantity;
        }
      }
      order.status = "confirmed";
      order.confirmedAt = now;
      order.updatedAt = now;
    } else if (action === "deliver") {
      if (order.status !== "confirmed") throw new StoreError("Solo se pueden entregar pedidos confirmados.");
      order.status = "delivered";
      order.deliveredAt = now;
      order.updatedAt = now;
    } else {
      if (order.status === "cancelled") throw new StoreError("El pedido ya está cancelado.");
      if (order.status === "delivered") throw new StoreError("Un pedido entregado no se puede cancelar desde el panel.");
      if ((order.paidTotal || 0) > 0) {
        throw new StoreError("No se puede cancelar un pedido con abonos registrados. Elimina primero los pagos.");
      }
      if (order.status === "confirmed") {
        for (const product of db.products) {
          for (const option of product.options) {
            const item = order.items.find((line) => line.productId === product.id && line.optionId === option.id);
            if (item) option.stock += item.quantity;
          }
        }
      }
      order.status = "cancelled";
      order.cancelledAt = now;
      order.updatedAt = now;
    }
    return { order: { ...order }, products: sortProducts(db.products) };
  });
  return result;
}

export async function recordPayment(
  code: string,
  raw: unknown,
): Promise<{ payment: PaymentRecord; order: OrderRecord }> {
  if (!raw || typeof raw !== "object") throw new StoreError("Los datos del abono no son válidos.");
  const input = raw as Record<string, unknown>;
  const method = parsePaymentMethod(input.method);
  const amount = integerInRange(input.amount, "Monto del abono", 1, 1000000000);
  const note = optionalString(input.note, 240) ?? "";
  const accountId = optionalString(input.accountId, 80) ?? null;
  const { result } = await mutateDatabase((db) => {
    const order = db.orders.find((candidate) => candidate.code === code);
    if (!order) throw new StoreError("No encontramos ese pedido.", 404);
    if (order.status === "cancelled") throw new StoreError("No se pueden registrar abonos en un pedido cancelado.");
    if (order.status === "pending") throw new StoreError("Primero confirma el pedido para poder registrar abonos.");
    const balance = balanceOf(order);
    if (balance <= 0) throw new StoreError("Este pedido ya está pagado por completo.");
    if (amount > balance) throw new StoreError(`El monto supera el saldo pendiente (${formatPrice(balance)}).`);
    let account: PaymentAccount | undefined;
    if (accountId) {
      account = db.paymentAccounts.find((candidate) => candidate.id === accountId);
      if (!account) throw new StoreError("La cuenta de cobro seleccionada no existe.");
      if (account.method !== method) throw new StoreError("La cuenta seleccionada no corresponde al método de pago.");
    }
    const now = new Date().toISOString();
    const payment: PaymentRecord = {
      id: newId("pago"),
      orderCode: order.code,
      customerId: order.customerId,
      amount,
      method,
      accountId: account?.id ?? null,
      accountName: account?.name ?? null,
      note,
      createdAt: now,
    };
    order.paidTotal = (order.paidTotal || 0) + amount;
    order.updatedAt = now;
    db.payments.push(payment);
    return { payment, order: { ...order } };
  });
  return result;
}

export async function deletePayment(paymentId: string): Promise<OrderRecord> {
  const id = cleanString(paymentId, "Pago", 3, 80);
  const { result } = await mutateDatabase((db) => {
    const payment = db.payments.find((candidate) => candidate.id === id);
    if (!payment) throw new StoreError("No encontramos ese pago.", 404);
    db.payments = db.payments.filter((candidate) => candidate.id !== id);
    const order = db.orders.find((candidate) => candidate.code === payment.orderCode);
    if (!order) throw new StoreError("No encontramos el pedido asociado a ese pago.", 404);
    order.paidTotal = db.payments
      .filter((candidate) => candidate.orderCode === order.code)
      .reduce((sum, candidate) => sum + candidate.amount, 0);
    order.updatedAt = new Date().toISOString();
    return { ...order };
  });
  return result;
}

export async function createCustomer(raw: unknown): Promise<Customer> {
  const input = validateCustomerInput(raw);
  const { result } = await mutateDatabase((db) => {
    if (db.customers.some((customer) => customer.phone === input.phone)) {
      throw new StoreError("Ya existe un cliente con ese número de teléfono.", 409);
    }
    const now = new Date().toISOString();
    const customer: Customer = { id: newId("cus"), ...input, createdAt: now, updatedAt: now };
    db.customers.push(customer);
    return { ...customer };
  });
  return result;
}

export async function updateCustomer(id: string, raw: unknown): Promise<Customer> {
  const customerId = cleanString(id, "Cliente", 3, 80);
  const input = validateCustomerInput(raw);
  const { result } = await mutateDatabase((db) => {
    const customer = db.customers.find((candidate) => candidate.id === customerId);
    if (!customer) throw new StoreError("No encontramos ese cliente.", 404);
    if (db.customers.some((candidate) => candidate.id !== customerId && candidate.phone === input.phone)) {
      throw new StoreError("Ya existe otro cliente con ese número de teléfono.", 409);
    }
    Object.assign(customer, input, { updatedAt: new Date().toISOString() });
    return { ...customer };
  });
  return result;
}

export async function deleteCustomer(id: string): Promise<void> {
  const customerId = cleanString(id, "Cliente", 3, 80);
  await mutateDatabase((db) => {
    const customer = db.customers.find((candidate) => candidate.id === customerId);
    if (!customer) throw new StoreError("No encontramos ese cliente.", 404);
    if (db.orders.some((order) => order.customerId === customerId)) {
      throw new StoreError("No se puede eliminar un cliente con pedidos registrados.", 409);
    }
    db.customers = db.customers.filter((candidate) => candidate.id !== customerId);
  });
}

export async function createPaymentAccount(raw: unknown): Promise<PaymentAccount> {
  const input = validateAccountInput(raw);
  const { result } = await mutateDatabase((db) => {
    if (db.paymentAccounts.some((account) => account.name.toLowerCase() === input.name.toLowerCase())) {
      throw new StoreError("Ya existe una cuenta con ese nombre.", 409);
    }
    const now = new Date().toISOString();
    const account: PaymentAccount = { id: newId("cta"), ...input, createdAt: now, updatedAt: now };
    db.paymentAccounts.push(account);
    return { ...account };
  });
  return result;
}

export async function updatePaymentAccount(id: string, raw: unknown): Promise<PaymentAccount> {
  const accountId = cleanString(id, "Cuenta", 3, 80);
  const input = validateAccountInput(raw);
  const { result } = await mutateDatabase((db) => {
    const account = db.paymentAccounts.find((candidate) => candidate.id === accountId);
    if (!account) throw new StoreError("No encontramos esa cuenta de cobro.", 404);
    if (db.paymentAccounts.some((candidate) => candidate.id !== accountId && candidate.name.toLowerCase() === input.name.toLowerCase())) {
      throw new StoreError("Ya existe otra cuenta con ese nombre.", 409);
    }
    Object.assign(account, input, { updatedAt: new Date().toISOString() });
    return { ...account };
  });
  return result;
}

export async function deletePaymentAccount(id: string): Promise<void> {
  const accountId = cleanString(id, "Cuenta", 3, 80);
  await mutateDatabase((db) => {
    if (!db.paymentAccounts.some((candidate) => candidate.id === accountId)) {
      throw new StoreError("No encontramos esa cuenta de cobro.", 404);
    }
    if (db.payments.some((payment) => payment.accountId === accountId)) {
      throw new StoreError("No se puede eliminar una cuenta que tiene pagos asociados.", 409);
    }
    db.paymentAccounts = db.paymentAccounts.filter((candidate) => candidate.id !== accountId);
  });
}

export async function createCategory(raw: unknown): Promise<Category> {
  const input = validateCategoryInput(raw);
  const { result } = await mutateDatabase((db) => {
    if (db.categories.some((category) => category.name.toLowerCase() === input.name.toLowerCase())) {
      throw new StoreError("Ya existe una categoría con ese nombre.", 409);
    }
    if (db.categories.some((category) => category.slug === input.slug)) {
      throw new StoreError("Ya existe una categoría con ese slug. Usa uno distinto.", 409);
    }
    const now = new Date().toISOString();
    const category: Category = { id: newId("cat", 4), ...input, createdAt: now, updatedAt: now };
    db.categories.push(category);
    return { ...category };
  });
  return result;
}

export async function updateCategory(id: string, raw: unknown): Promise<Category> {
  const categoryId = cleanString(id, "Categoría", 1, 80);
  const input = validateCategoryInput(raw);
  const { result } = await mutateDatabase((db) => {
    const category = db.categories.find((item) => item.id === categoryId);
    if (!category) throw new StoreError("No encontramos esa categoría.", 404);
    if (db.categories.some((item) => item.id !== categoryId && item.name.toLowerCase() === input.name.toLowerCase())) {
      throw new StoreError("Ya existe otra categoría con ese nombre.", 409);
    }
    if (db.categories.some((item) => item.id !== categoryId && item.slug === input.slug)) {
      throw new StoreError("Ya existe otra categoría con ese slug.", 409);
    }
    Object.assign(category, input, { updatedAt: new Date().toISOString() });
    return { ...category };
  });
  return result;
}

export async function deleteCategory(id: string): Promise<void> {
  const categoryId = cleanString(id, "Categoría", 1, 80);
  await mutateDatabase((db) => {
    if (!db.categories.some((item) => item.id === categoryId)) {
      throw new StoreError("No encontramos esa categoría.", 404);
    }
    const subcategoryCount = db.subcategories.filter((item) => item.categoryId === categoryId).length;
    if (subcategoryCount > 0) {
      throw new StoreError("No se puede eliminar la categoría: primero elimina o reasigna sus subcategorías.", 409);
    }
    const productCount = db.products.filter((product) => product.categoryId === categoryId).length;
    if (productCount > 0) {
      throw new StoreError("No se puede eliminar la categoría: tiene productos asociados. Reasígnalos primero.", 409);
    }
    db.categories = db.categories.filter((item) => item.id !== categoryId);
  });
}

export async function createSubcategory(raw: unknown): Promise<Subcategory> {
  const input = validateSubcategoryInput(raw);
  const { result } = await mutateDatabase((db) => {
    if (!db.categories.some((category) => category.id === input.categoryId)) {
      throw new StoreError("La categoría seleccionada no existe.", 400);
    }
    if (db.subcategories.some((item) => item.categoryId === input.categoryId && item.name.toLowerCase() === input.name.toLowerCase())) {
      throw new StoreError("Ya existe una subcategoría con ese nombre en esta categoría.", 409);
    }
    if (db.subcategories.some((item) => item.categoryId === input.categoryId && item.slug === input.slug)) {
      throw new StoreError("Ya existe una subcategoría con ese slug en esta categoría.", 409);
    }
    const now = new Date().toISOString();
    const subcategory: Subcategory = { id: newId("sub", 4), ...input, createdAt: now, updatedAt: now };
    db.subcategories.push(subcategory);
    return { ...subcategory };
  });
  return result;
}

export async function updateSubcategory(id: string, raw: unknown): Promise<Subcategory> {
  const subcategoryId = cleanString(id, "Subcategoría", 1, 80);
  const input = validateSubcategoryInput(raw);
  const { result } = await mutateDatabase((db) => {
    const subcategory = db.subcategories.find((item) => item.id === subcategoryId);
    if (!subcategory) throw new StoreError("No encontramos esa subcategoría.", 404);
    if (!db.categories.some((category) => category.id === input.categoryId)) {
      throw new StoreError("La categoría seleccionada no existe.", 400);
    }
    if (
      db.subcategories.some(
        (item) =>
          item.id !== subcategoryId &&
          item.categoryId === input.categoryId &&
          item.name.toLowerCase() === input.name.toLowerCase(),
      )
    ) {
      throw new StoreError("Ya existe otra subcategoría con ese nombre en esta categoría.", 409);
    }
    if (
      db.subcategories.some(
        (item) => item.id !== subcategoryId && item.categoryId === input.categoryId && item.slug === input.slug,
      )
    ) {
      throw new StoreError("Ya existe otra subcategoría con ese slug en esta categoría.", 409);
    }
    const previousCategoryId = subcategory.categoryId;
    Object.assign(subcategory, input, { updatedAt: new Date().toISOString() });
    if (previousCategoryId !== input.categoryId) {
      const now = new Date().toISOString();
      for (const product of db.products) {
        if (product.subcategoryId === subcategoryId) {
          product.categoryId = input.categoryId;
          product.updatedAt = now;
        }
      }
    }
    return { ...subcategory };
  });
  return result;
}

export async function deleteSubcategory(id: string): Promise<void> {
  const subcategoryId = cleanString(id, "Subcategoría", 1, 80);
  await mutateDatabase((db) => {
    if (!db.subcategories.some((item) => item.id === subcategoryId)) {
      throw new StoreError("No encontramos esa subcategoría.", 404);
    }
    if (db.products.some((product) => product.subcategoryId === subcategoryId)) {
      throw new StoreError("No se puede eliminar la subcategoría: tiene productos asociados. Reasígnalos primero.", 409);
    }
    db.subcategories = db.subcategories.filter((item) => item.id !== subcategoryId);
  });
}

function resolvePurchaseItems(db: AzulDatabase, inputItems: PurchaseItemInput[]): PurchaseItem[] {
  return inputItems.map((line) => {
    const product = db.products.find((item) => item.id === line.productId);
    const option = product?.options.find((item) => item.id === line.optionId);
    if (!product || !option) {
      throw new StoreError("Uno de los productos o presentaciones de la compra ya no existe en el catálogo.");
    }
    const lineTotal = line.quantity * line.unitCost;
    if (!Number.isSafeInteger(lineTotal)) throw new StoreError("El valor de una línea es demasiado grande.");
    return {
      productId: product.id,
      optionId: option.id,
      productName: product.name,
      optionLabel: option.label,
      quantity: line.quantity,
      unitCost: line.unitCost,
      lineTotal,
    };
  });
}

function purchaseNumber(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "2-digit",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "";
  const suffix = randomBytes(2).toString("hex").toUpperCase();
  return `CMP-${get("year")}${get("month")}${get("day")}-${suffix}`;
}

function purchaseTotal(items: PurchaseItem[]): number {
  const total = items.reduce((sum, item) => sum + item.lineTotal, 0);
  if (!Number.isSafeInteger(total)) throw new StoreError("El total de la compra es demasiado grande.");
  return total;
}

export async function createPurchase(raw: unknown): Promise<Purchase> {
  const input = parsePurchaseInput(raw);
  const { result } = await mutateDatabase((db) => {
    const items = resolvePurchaseItems(db, input.items);
    const now = new Date().toISOString();
    let number = "";
    for (let attempt = 0; attempt < 30; attempt++) {
      const candidate = purchaseNumber();
      if (!db.purchases.some((purchase) => purchase.number === candidate)) {
        number = candidate;
        break;
      }
    }
    if (!number) throw new StoreError("No pudimos generar el número de compra. Intenta nuevamente.", 500);
    const purchase: Purchase = {
      id: newId("cmp", 5),
      number,
      supplier: input.supplier,
      invoiceNumber: input.invoiceNumber,
      purchasedAt: input.purchasedAt,
      notes: input.notes,
      items,
      total: purchaseTotal(items),
      currency: "COP",
      status: "draft",
      createdAt: now,
      updatedAt: now,
    };
    db.purchases.push(purchase);
    return { ...purchase, items: purchase.items.map((item) => ({ ...item })) };
  });
  return result;
}

export async function updatePurchase(id: string, raw: unknown): Promise<Purchase> {
  const purchaseId = cleanString(id, "Compra", 3, 80);
  const input = parsePurchaseInput(raw);
  const { result } = await mutateDatabase((db) => {
    const purchase = db.purchases.find((item) => item.id === purchaseId);
    if (!purchase) throw new StoreError("No encontramos esa compra.", 404);
    if (purchase.status !== "draft") {
      throw new StoreError("Solo se pueden editar compras en borrador. Revierte primero una compra confirmada.");
    }
    const items = resolvePurchaseItems(db, input.items);
    purchase.supplier = input.supplier;
    purchase.invoiceNumber = input.invoiceNumber;
    purchase.purchasedAt = input.purchasedAt;
    purchase.notes = input.notes;
    purchase.items = items;
    purchase.total = purchaseTotal(items);
    purchase.updatedAt = new Date().toISOString();
    delete purchase.revertedAt;
    return { ...purchase, items: purchase.items.map((item) => ({ ...item })) };
  });
  return result;
}

export async function deletePurchase(id: string): Promise<void> {
  const purchaseId = cleanString(id, "Compra", 3, 80);
  await mutateDatabase((db) => {
    const purchase = db.purchases.find((item) => item.id === purchaseId);
    if (!purchase) throw new StoreError("No encontramos esa compra.", 404);
    if (purchase.status !== "draft") {
      throw new StoreError("Solo se pueden eliminar compras en borrador. Revierte primero una compra confirmada.", 409);
    }
    db.purchases = db.purchases.filter((item) => item.id !== purchaseId);
  });
}

export async function updatePurchaseStatus(
  id: string,
  rawAction: unknown,
): Promise<{ purchase: Purchase; products: Product[] }> {
  const purchaseId = cleanString(id, "Compra", 3, 80);
  const action = cleanString(rawAction, "Acción de compra", 2, 20);
  if (action !== "confirm" && action !== "revert") throw new StoreError("La acción de compra no es válida.");
  const { result } = await mutateDatabase((db) => {
    const purchase = db.purchases.find((item) => item.id === purchaseId);
    if (!purchase) throw new StoreError("No encontramos esa compra.", 404);
    const now = new Date().toISOString();
    if (action === "confirm") {
      if (purchase.status !== "draft") throw new StoreError("Esta compra ya está confirmada.");
      for (const item of purchase.items) {
        const product = db.products.find((candidate) => candidate.id === item.productId);
        const option = product?.options.find((candidate) => candidate.id === item.optionId);
        if (!product || !option) {
          throw new StoreError(`El producto o presentación «${item.productName} · ${item.optionLabel}» ya no existe en el catálogo.`);
        }
        if (option.stock + item.quantity > 1000000) {
          throw new StoreError(`El stock resultante de ${item.productName} (${item.optionLabel}) supera el máximo permitido.`);
        }
      }
      for (const item of purchase.items) {
        const product = db.products.find((candidate) => candidate.id === item.productId)!;
        const option = product.options.find((candidate) => candidate.id === item.optionId)!;
        const previous = option.cost;
        option.stock += item.quantity;
        item.previousCost = typeof previous === "number" ? previous : null;
        option.cost = item.unitCost;
        product.updatedAt = now;
      }
      purchase.status = "confirmed";
      purchase.confirmedAt = now;
      purchase.updatedAt = now;
      delete purchase.revertedAt;
    } else {
      if (purchase.status !== "confirmed") {
        throw new StoreError("Solo se pueden revertir compras confirmadas.");
      }
      for (const item of purchase.items) {
        const product = db.products.find((candidate) => candidate.id === item.productId);
        const option = product?.options.find((candidate) => candidate.id === item.optionId);
        if (!product || !option) {
          throw new StoreError(`El producto o presentación «${item.productName} · ${item.optionLabel}» ya no existe en el catálogo.`);
        }
        if (option.stock < item.quantity) {
          throw new StoreError(
            `No hay stock suficiente de ${item.productName} (${item.optionLabel}) para revertir esta compra. Hay ${option.stock} y se necesitan ${item.quantity}.`,
          );
        }
      }
      for (const item of purchase.items) {
        const product = db.products.find((candidate) => candidate.id === item.productId)!;
        const option = product.options.find((candidate) => candidate.id === item.optionId)!;
        option.stock -= item.quantity;
        if (option.cost === item.unitCost) {
          if (typeof item.previousCost === "number") option.cost = item.previousCost;
          else delete option.cost;
        }
        product.updatedAt = now;
      }
      purchase.status = "draft";
      purchase.revertedAt = now;
      purchase.updatedAt = now;
      delete purchase.confirmedAt;
    }
    return {
      purchase: { ...purchase, items: purchase.items.map((item) => ({ ...item })) },
      products: sortProducts(db.products),
    };
  });
  return result;
}

function validDateString(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00.000-05:00`);
  if (Number.isNaN(date.getTime())) return false;
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(date) === value;
}

export async function getReportDetail(fromRaw: unknown, toRaw: unknown): Promise<ReportDetail> {
  const from = typeof fromRaw === "string" ? fromRaw : "";
  const to = typeof toRaw === "string" ? toRaw : "";
  if (!validDateString(from) || !validDateString(to)) {
    throw new StoreError("Selecciona una fecha inicial y una fecha final válidas.");
  }
  if (from > to) throw new StoreError("La fecha inicial no puede ser posterior a la fecha final.");
  const fromTime = new Date(`${from}T00:00:00.000-05:00`).getTime();
  const toTime = new Date(`${to}T23:59:59.999-05:00`).getTime();
  const inRange = (value?: string | null): boolean => {
    if (!value) return false;
    const time = new Date(value).getTime();
    return Number.isFinite(time) && time >= fromTime && time <= toTime;
  };
  const { db } = await loadDatabase();
  const orders = db.orders;
  const payments = db.payments;
  const customers = db.customers;
  const products = db.products;
  const now = Date.now();
  const nowIso = new Date(now).toISOString();

  const salesOrders = orders.filter(
    (order) => (order.status === "confirmed" || order.status === "delivered") && inRange(order.confirmedAt || order.createdAt),
  );
  const salesTotal = salesOrders.reduce((sum, order) => sum + order.total, 0);
  const discounts = salesOrders.reduce((sum, order) => sum + (order.discount || 0), 0);
  const ordersCount = salesOrders.length;
  const averageTicket = ordersCount > 0 ? Math.round(salesTotal / ordersCount) : 0;
  let cogs = 0;
  let itemsWithoutCost = 0;
  for (const order of salesOrders) {
    for (const item of order.items) {
      if (typeof item.unitCost === "number") cogs += item.unitCost * item.quantity;
      else itemsWithoutCost += 1;
    }
  }
  const grossProfit = salesTotal - cogs;
  const marginPct = salesTotal > 0 ? (grossProfit / salesTotal) * 100 : null;

  const periodPayments = payments.filter((payment) => inRange(payment.createdAt));
  const paymentGroups = new Map<PaymentMethod, { method: PaymentMethod; label: string; count: number; total: number }>();
  const accountGroups = new Map<string, { method: PaymentMethod; account: string; count: number; total: number }>();
  for (const payment of periodPayments) {
    const row = paymentGroups.get(payment.method) ?? {
      method: payment.method,
      label: PAYMENT_METHOD_LABELS[payment.method],
      count: 0,
      total: 0,
    };
    row.count += 1;
    row.total += payment.amount;
    paymentGroups.set(payment.method, row);
    const account = payment.accountName || "Sin cuenta";
    const key = `${payment.method}::${account}`;
    const accountRow = accountGroups.get(key) ?? { method: payment.method, account, count: 0, total: 0 };
    accountRow.count += 1;
    accountRow.total += payment.amount;
    accountGroups.set(key, accountRow);
  }
  const paymentsByAccount = Array.from(accountGroups.values()).sort((a, b) => b.total - a.total);

  const ordersByCode = new Map(orders.map((order) => [order.code, order]));
  const customersById = new Map(customers.map((customer) => [customer.id, customer]));
  const paymentsList = [...periodPayments]
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    .map((payment) => {
      const order = ordersByCode.get(payment.orderCode);
      const customer = order?.customerId ? customersById.get(order.customerId) : undefined;
      return {
        id: payment.id,
        createdAt: payment.createdAt,
        code: payment.orderCode,
        customerName: customer?.name || order?.customer.name || "Cliente",
        method: payment.method,
        account: payment.accountName || "Sin cuenta",
        amount: payment.amount,
        note: payment.note || "",
      };
    });

  const channelGroups = new Map<"web" | "manual", { channel: "web" | "manual"; label: string; count: number; total: number }>();
  for (const order of salesOrders) {
    const channel = order.channel === "manual" ? "manual" : "web";
    const row = channelGroups.get(channel) ?? {
      channel,
      label: channel === "manual" ? "Venta directa" : "Tienda web",
      count: 0,
      total: 0,
    };
    row.count += 1;
    row.total += order.total;
    channelGroups.set(channel, row);
  }

  const productGroups = new Map<
    string,
    {
      productId: string;
      productName: string;
      qty: number;
      revenue: number;
      cost: number;
      profit: number;
      costComplete: boolean;
    }
  >();
  for (const order of salesOrders) {
    for (const item of order.items) {
      const key = item.productId || item.productName;
      const row = productGroups.get(key) ?? {
        productId: item.productId,
        productName: item.productName,
        qty: 0,
        revenue: 0,
        cost: 0,
        profit: 0,
        costComplete: true,
      };
      row.qty += item.quantity;
      row.revenue += item.lineTotal;
      if (typeof item.unitCost === "number") row.cost += item.unitCost * item.quantity;
      else row.costComplete = false;
      row.profit = row.revenue - row.cost;
      productGroups.set(key, row);
    }
  }
  const topProducts = Array.from(productGroups.values()).sort((a, b) => b.revenue - a.revenue);

  const receivableOrders = orders.filter(
    (order) => (order.status === "confirmed" || order.status === "delivered") && balanceOf(order) > 0,
  );
  const aging: ReportAging = { d0_15: 0, d16_30: 0, d31_60: 0, d60: 0, c0_15: 0, c16_30: 0, c31_60: 0, c60: 0 };
  const debtors = receivableOrders
    .map((order) => {
      const since = new Date(order.confirmedAt || order.createdAt).getTime();
      const days = Math.max(0, Math.floor((now - since) / 86400000));
      const bucket = days <= 15 ? "0_15" : days <= 30 ? "16_30" : days <= 60 ? "31_60" : "60";
      aging[`d${bucket}` as keyof ReportAging] += balanceOf(order);
      aging[`c${bucket}` as keyof ReportAging] += 1;
      return {
        code: order.code,
        customerName: order.customer.name,
        customerPhone: order.customer.phone,
        total: order.total,
        paidTotal: order.paidTotal || 0,
        balance: balanceOf(order),
        days,
        confirmedAt: order.confirmedAt || order.createdAt,
      };
    })
    .sort((a, b) => b.days - a.days || b.balance - a.balance);
  const receivableTotal = receivableOrders.reduce((sum, order) => sum + balanceOf(order), 0);

  let inventoryUnits = 0;
  let inventoryValue = 0;
  let productsWithoutCost = 0;
  let lowStock = 0;
  for (const product of products) {
    let hasUncostedStock = false;
    let low = false;
    for (const option of product.options) {
      inventoryUnits += option.stock;
      if (typeof option.cost === "number") inventoryValue += option.cost * option.stock;
      else if (option.stock > 0) hasUncostedStock = true;
      if (option.stock <= 3) low = true;
    }
    if (hasUncostedStock) productsWithoutCost += 1;
    if (low) lowStock += 1;
  }

  const periodPurchases = db.purchases.filter(
    (purchase) => purchase.status === "confirmed" && purchase.purchasedAt >= from && purchase.purchasedAt <= to,
  );
  const purchasesBySupplierMap = new Map<string, { supplier: string; count: number; total: number }>();
  for (const purchase of periodPurchases) {
    const row = purchasesBySupplierMap.get(purchase.supplier) ?? {
      supplier: purchase.supplier,
      count: 0,
      total: 0,
    };
    row.count += 1;
    row.total += purchase.total;
    purchasesBySupplierMap.set(purchase.supplier, row);
  }
  const purchasesBySupplier = Array.from(purchasesBySupplierMap.values()).sort((a, b) => b.total - a.total);
  const purchasesList = [...periodPurchases]
    .sort((a, b) => (a.purchasedAt < b.purchasedAt ? 1 : a.purchasedAt > b.purchasedAt ? -1 : a.createdAt < b.createdAt ? 1 : -1))
    .map((purchase) => ({
      id: purchase.id,
      number: purchase.number,
      supplier: purchase.supplier,
      purchasedAt: purchase.purchasedAt,
      confirmedAt: purchase.confirmedAt ?? null,
      total: purchase.total,
      itemsCount: purchase.items.reduce((sum, item) => sum + item.quantity, 0),
      note: purchase.notes || "",
    }));

  const methods: PaymentMethod[] = ["efectivo", "nequi", "transferencia", "tarjeta", "otro"];
  const paymentsSummary = methods
    .map((method) => paymentGroups.get(method))
    .filter((row): row is { method: PaymentMethod; label: string; count: number; total: number } => Boolean(row))
    .sort((a, b) => b.total - a.total);

  return {
    from,
    to,
    generatedAt: nowIso,
    ordersCount,
    salesTotal,
    discounts,
    cogs,
    grossProfit,
    marginPct,
    averageTicket,
    itemsWithoutCost,
    paymentsCount: periodPayments.length,
    paymentsTotal: periodPayments.reduce((sum, payment) => sum + payment.amount, 0),
    payments: paymentsSummary,
    paymentsByAccount,
    paymentsList,
    channels: Array.from(channelGroups.values()),
    topProducts,
    receivableTotal,
    receivableCount: receivableOrders.length,
    aging,
    debtors,
    newCustomersCount: customers.filter((customer) => inRange(customer.createdAt)).length,
    inventoryUnits,
    inventoryProducts: products.length,
    inventoryValue,
    lowStock,
    productsWithoutCost,
    purchasesCount: periodPurchases.length,
    purchasesTotal: periodPurchases.reduce((sum, purchase) => sum + purchase.total, 0),
    purchasesBySupplier,
    purchasesList,
  };
}
