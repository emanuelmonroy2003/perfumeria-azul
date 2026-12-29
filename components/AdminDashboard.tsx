"use client";

import {
  AlertTriangle,
  BarChart3,
  Ban,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  Loader2,
  LogOut,
  MessageCircle,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShoppingBag,
  Trash2,
  TrendingUp,
  Truck,
  Upload,
  Users,
  Wallet,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import AdminCustomersPanel from "@/components/AdminCustomersPanel";
import AdminCategoriesPanel from "@/components/AdminCategoriesPanel";
import AdminPurchasesPanel from "@/components/AdminPurchasesPanel";
import AdminReportsPanel from "@/components/AdminReportsPanel";
import {
  familyFilters,
  formatPrice,
  getLowestPrice,
  type FamilyId,
  type Product,
  type StoreSettings,
} from "@/lib/catalog";
import type {
  Customer,
  Category,
  OrderRecord,
  OrderStatus,
  PaymentAccount,
  PaymentMethod,
  PaymentRecord,
  Purchase,
  Subcategory,
} from "@/lib/store";

type AdminTab =
  | "overview"
  | "orders"
  | "customers"
  | "reports"
  | "products"
  | "categories"
  | "purchases"
  | "settings";
type Notice = { kind: "success" | "error"; text: string } | null;
type OptionDraft = { id: string; label: string; price: string; cost: string; stock: string };
type ProductDraft = {
  id: string;
  name: string;
  concentration: string;
  family: FamilyId;
  olfactiveFamily: string;
  tagline: string;
  description: string;
  notes: { top: string; heart: string; base: string };
  options: OptionDraft[];
  image: string;
  imageAlt: string;
  badge: string;
  background: string;
  accent: string;
  intensity: Product["intensity"];
  longevity: Product["longevity"];
  trail: Product["trail"];
  moments: Product["moments"];
  quizMood: Product["quizMood"];
  active: boolean;
  sortOrder: string;
  categoryId: string;
  subcategoryId: string;
  createdAt?: string;
};
type SettingsDraft = { whatsappNumber: string; announcement: [string, string, string] };
type AccountDraft = { name: string; method: PaymentMethod; detail: string };

type AdminDashboardProps = {
  initialProducts: Product[];
  initialSettings: StoreSettings;
  initialOrders: OrderRecord[];
  initialCustomers: Customer[];
  initialPayments: PaymentRecord[];
  initialPaymentAccounts: PaymentAccount[];
  initialCategories: Category[];
  initialSubcategories: Subcategory[];
  initialPurchases: Purchase[];
  storageReady: boolean;
  initialError?: string;
};

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  delivered: "Entregado",
  cancelled: "Cancelado",
};
const PAYMENT_METHODS: PaymentMethod[] = ["efectivo", "nequi", "transferencia", "tarjeta", "otro"];
const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  efectivo: "Efectivo",
  nequi: "Nequi",
  transferencia: "Transferencia",
  tarjeta: "Tarjeta",
  otro: "Otro",
};
const FAMILY_LABELS: Record<FamilyId, string> = {
  frescos: "Frescos",
  florales: "Florales",
  amaderados: "Amaderados",
  orientales: "Orientales",
  sets: "Para regalar",
};
const QUIZ_LABELS: Array<{ value: Product["quizMood"]; label: string }> = [
  { value: "luz", label: "Luz y frescura" },
  { value: "floral", label: "Dulzura y sofisticación" },
  { value: "calidez", label: "Misterio y calidez" },
  { value: "caracter", label: "Presencia y carácter" },
  { value: "regalo", label: "Quiero regalar" },
];

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Ocurrió un error inesperado.";
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const isForm = options.body instanceof FormData;
  const response = await fetch(url, {
    ...options,
    credentials: "same-origin",
    headers: isForm ? options.headers : { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const data = (await response.json().catch(() => null)) as
    | (T & { error?: string })
    | { error?: string }
    | null;
  if (response.status === 401) {
    window.location.href = "/admin/login";
    throw new Error("Tu sesión expiró. Inicia sesión nuevamente.");
  }
  if (!response.ok) {
    throw new Error(data && "error" in data && data.error ? data.error : "No pudimos completar la operación.");
  }
  return data as T;
}

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50);
}

function uniqueProductId(name: string, products: Product[]): string {
  const base = slugify(name) || "producto";
  let candidate = base;
  let suffix = 2;
  while (products.some((product) => product.id === candidate)) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

function newOptionId(existing: OptionDraft[]): string {
  let candidate = `opcion-${Math.random().toString(36).slice(2, 6)}`;
  while (existing.some((option) => option.id === candidate)) {
    candidate = `opcion-${Math.random().toString(36).slice(2, 6)}`;
  }
  return candidate;
}

function splitList(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function formatDate(value?: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Bogota",
  }).format(date);
}

function emptyDraft(productCount: number): ProductDraft {
  return {
    id: "",
    name: "",
    concentration: "Eau de Parfum",
    family: "florales",
    olfactiveFamily: "",
    tagline: "",
    description: "",
    notes: { top: "", heart: "", base: "" },
    options: [{ id: "100ml", label: "100 ml", price: "", cost: "", stock: "10" }],
    image: "/logo-azul.png",
    imageAlt: "",
    badge: "",
    background: "#dfe9f4",
    accent: "#244d84",
    intensity: 3,
    longevity: 3,
    trail: 3,
    moments: ["ambos"],
    quizMood: "floral",
    active: true,
    sortOrder: String(productCount + 1),
    categoryId: "",
    subcategoryId: "",
  };
}

function draftFromProduct(product: Product, index: number): ProductDraft {
  return {
    id: product.id,
    name: product.name,
    concentration: product.concentration,
    family: product.family,
    olfactiveFamily: product.olfactiveFamily,
    tagline: product.tagline,
    description: product.description,
    notes: {
      top: product.notes.top.join(", "),
      heart: product.notes.heart.join(", "),
      base: product.notes.base.join(", "),
    },
    options: product.options.map((option) => ({
      id: option.id,
      label: option.label,
      price: String(option.price),
      cost: typeof option.cost === "number" ? String(option.cost) : "",
      stock: String(option.stock),
    })),
    image: product.image,
    imageAlt: product.imageAlt,
    badge: product.badge || "",
    background: product.tone.background,
    accent: product.tone.accent,
    intensity: product.intensity,
    longevity: product.longevity,
    trail: product.trail,
    moments: [...product.moments],
    quizMood: product.quizMood,
    active: product.active !== false,
    sortOrder: String(product.sortOrder ?? index + 1),
    categoryId: product.categoryId ?? "",
    subcategoryId: product.subcategoryId ?? "",
    createdAt: product.createdAt,
  };
}

function productFromDraft(
  draft: ProductDraft,
  originalId: string | null,
  allProducts: Product[],
): Product {
  const parsedSort = Number(draft.sortOrder);
  return {
    id: originalId || uniqueProductId(draft.name, allProducts),
    name: draft.name.trim(),
    concentration: draft.concentration.trim(),
    family: draft.family,
    olfactiveFamily: draft.olfactiveFamily.trim(),
    tagline: draft.tagline.trim(),
    description: draft.description.trim(),
    notes: {
      top: splitList(draft.notes.top),
      heart: splitList(draft.notes.heart),
      base: splitList(draft.notes.base),
    },
    options: draft.options.map((option) => ({
      id: option.id,
      label: option.label.trim(),
      price: Number(option.price),
      cost: option.cost === "" ? undefined : Number(option.cost),
      stock: Number(option.stock),
    })),
    image: draft.image.trim(),
    imageAlt: draft.imageAlt.trim() || draft.name.trim(),
    badge: draft.badge.trim() || undefined,
    tone: { background: draft.background, accent: draft.accent },
    intensity: draft.intensity,
    longevity: draft.longevity,
    trail: draft.trail,
    moments: draft.moments,
    quizMood: draft.quizMood,
    active: draft.active,
    sortOrder: Number.isFinite(parsedSort) ? parsedSort : allProducts.length + 1,
    categoryId: draft.categoryId || null,
    subcategoryId: draft.categoryId && draft.subcategoryId ? draft.subcategoryId : null,
    createdAt: draft.createdAt,
    updatedAt: new Date().toISOString(),
  };
}

export default function AdminDashboard({
  initialProducts,
  initialSettings,
  initialOrders,
  initialCustomers,
  initialPayments,
  initialPaymentAccounts,
  initialCategories,
  initialSubcategories,
  initialPurchases,
  storageReady,
  initialError,
}: AdminDashboardProps) {
  const router = useRouter();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [customers, setCustomers] = useState<Customer[]>(initialCustomers);
  const [payments, setPayments] = useState<PaymentRecord[]>(initialPayments);
  const [paymentAccounts, setPaymentAccounts] = useState<PaymentAccount[]>(initialPaymentAccounts);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [subcategories, setSubcategories] = useState<Subcategory[]>(initialSubcategories);
  const [purchases, setPurchases] = useState<Purchase[]>(initialPurchases);
  const [settings, setSettings] = useState<StoreSettings>(initialSettings);
  const [settingsDraft, setSettingsDraft] = useState<SettingsDraft>({
    whatsappNumber: initialSettings.whatsappNumber,
    announcement: [...initialSettings.announcement] as SettingsDraft["announcement"],
  });
  const [editing, setEditing] = useState<ProductDraft | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [productQuery, setProductQuery] = useState("");
  const [orderFilter, setOrderFilter] = useState<"all" | OrderStatus>("all");
  const [busyOrder, setBusyOrder] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [accountDraft, setAccountDraft] = useState<AccountDraft>({ name: "", method: "efectivo", detail: "" });
  const [accountBusy, setAccountBusy] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const notify = (kind: "success" | "error", text: string) => setNotice({ kind, text });

  const pendingOrders = orders.filter((order) => order.status === "pending").length;
  const activeProducts = products.filter((product) => product.active !== false).length;
  const totalStock = products.reduce((sum, product) => sum + product.options.reduce((total, option) => total + option.stock, 0), 0);
  const confirmedRevenue = orders
    .filter((order) => order.status === "confirmed" || order.status === "delivered")
    .reduce((sum, order) => sum + order.total, 0);
  const lowStock = products
    .flatMap((product) =>
      product.options
        .filter((option) => option.stock <= 3)
        .map((option) => ({ product, option })),
    )
    .slice(0, 8);
  const recentOrders = orders.slice(0, 5);
  const totalReceivable = orders
    .filter((order) => order.status === "confirmed" || order.status === "delivered")
    .reduce((sum, order) => sum + Math.max(0, order.total - (order.paidTotal || 0)), 0);

  const filteredProducts = useMemo(() => {
    const query = productQuery
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    return products.filter((product) => {
      if (!query) return true;
      const haystack = `${product.name} ${product.olfactiveFamily} ${product.concentration}`
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
      return haystack.includes(query);
    });
  }, [productQuery, products]);

  const filteredOrders = useMemo(
    () => orders.filter((order) => orderFilter === "all" || order.status === orderFilter),
    [orderFilter, orders],
  );

  const persistProducts = async (
    nextProducts: Product[],
    successMessage: string,
  ): Promise<{ ok: true; products: Product[] } | { ok: false; error: string }> => {
    const previous = products;
    setProducts(nextProducts);
    try {
      const result = await apiFetch<{ ok: true; products: Product[] }>("/api/admin/catalog", {
        method: "PUT",
        body: JSON.stringify({ products: nextProducts }),
      });
      setProducts(result.products);
      notify("success", successMessage);
      return { ok: true, products: result.products };
    } catch (error) {
      setProducts(previous);
      const message = errorMessage(error);
      notify("error", message);
      return { ok: false, error: message };
    }
  };

  const openNewProduct = () => {
    const defaultCategoryId = categories[0]?.id ?? "";
    const defaultSubcategoryId =
      subcategories.find((subcategory) => subcategory.categoryId === defaultCategoryId)?.id ?? "";
    setEditing({ ...emptyDraft(products.length), categoryId: defaultCategoryId, subcategoryId: defaultSubcategoryId });
    setEditingId(null);
    setModalError(null);
  };

  const openEditProduct = (product: Product, index: number) => {
    setEditing(draftFromProduct(product, index));
    setEditingId(product.id);
    setModalError(null);
  };

  const updateDraft = (patch: Partial<ProductDraft>) => {
    setEditing((current) => (current ? { ...current, ...patch } : current));
  };

  const updateDraftNotes = (key: keyof ProductDraft["notes"], value: string) => {
    setEditing((current) => (current ? { ...current, notes: { ...current.notes, [key]: value } } : current));
  };

  const updateOption = (id: string, patch: Partial<OptionDraft>) => {
    setEditing((current) =>
      current
        ? { ...current, options: current.options.map((option) => (option.id === id ? { ...option, ...patch } : option)) }
        : current,
    );
  };

  const addOption = () => {
    setEditing((current) =>
      current
        ? {
            ...current,
            options: [
              ...current.options,
              { id: newOptionId(current.options), label: "50 ml", price: "", cost: "", stock: "10" },
            ],
          }
        : current,
    );
  };

  const removeOption = (id: string) => {
    setEditing((current) =>
      current && current.options.length > 1
        ? { ...current, options: current.options.filter((option) => option.id !== id) }
        : current,
    );
  };

  const toggleMoment = (moment: "dia" | "noche" | "ambos") => {
    setEditing((current) => {
      if (!current) return current;
      const exists = current.moments.includes(moment);
      const moments = exists ? current.moments.filter((item) => item !== moment) : [...current.moments, moment];
      return moments.length ? { ...current, moments: moments as Product["moments"] } : current;
    });
  };

  const saveProduct = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing || saving) return;
    setSaving(true);
    setModalError(null);
    try {
      const product = productFromDraft(editing, editingId, products);
      const nextProducts = editingId
        ? products.map((item) => (item.id === editingId ? product : item))
        : [...products, product];
      const result = await persistProducts(
        nextProducts,
        editingId ? "Producto actualizado correctamente." : "Producto creado y publicado en la tienda.",
      );
      if (result.ok) {
        setEditing(null);
        setEditingId(null);
      } else {
        setModalError(result.error);
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleProductActive = async (product: Product) => {
    const nextActive = product.active === false;
    const nextProducts = products.map((item) => (item.id === product.id ? { ...item, active: nextActive } : item));
    await persistProducts(
      nextProducts,
      `${product.name} ahora está ${nextActive ? "publicado" : "oculto"} en la tienda.`,
    );
  };

  const deleteProduct = async (product: Product) => {
    if (
      !window.confirm(
        `¿Eliminar «${product.name}» del catálogo? Los pedidos ya registrados conservarán su historial. Esta acción no se puede deshacer.`,
      )
    ) {
      return;
    }
    await persistProducts(
      products.filter((item) => item.id !== product.id),
      `${product.name} fue eliminado del catálogo.`,
    );
  };

  const uploadImage = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !editing) return;
    setUploading(true);
    setModalError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const result = await apiFetch<{ url: string }>("/api/admin/upload", { method: "POST", body: form });
      updateDraft({ image: result.url, imageAlt: editing.imageAlt || editing.name });
      notify("success", "Imagen subida. Recuerda guardar los cambios del producto.");
    } catch (error) {
      setModalError(errorMessage(error));
    } finally {
      setUploading(false);
    }
  };

  const saveSettings = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (savingSettings) return;
    setSavingSettings(true);
    setSettingsError(null);
    try {
      const result = await apiFetch<{ ok: true; settings: StoreSettings }>("/api/admin/settings", {
        method: "PUT",
        body: JSON.stringify(settingsDraft),
      });
      setSettings(result.settings);
      setSettingsDraft({
        whatsappNumber: result.settings.whatsappNumber,
        announcement: [...result.settings.announcement] as SettingsDraft["announcement"],
      });
      notify("success", "Configuración guardada. La tienda la aplicará en la próxima carga de página.");
    } catch (error) {
      const message = errorMessage(error);
      setSettingsError(message);
      notify("error", message);
    } finally {
      setSavingSettings(false);
    }
  };

  const refreshAdminData = async (): Promise<void> => {
    setRefreshing(true);
    try {
      const data = await apiFetch<{
        products: Product[];
        orders: OrderRecord[];
        customers: Customer[];
        payments: PaymentRecord[];
        paymentAccounts: PaymentAccount[];
        categories: Category[];
        subcategories: Subcategory[];
        purchases: Purchase[];
      }>("/api/admin/data");
      setProducts(data.products);
      setOrders(data.orders);
      setCustomers(data.customers);
      setPayments(data.payments);
      setPaymentAccounts(data.paymentAccounts);
      setCategories(data.categories);
      setSubcategories(data.subcategories);
      setPurchases(data.purchases);
      setDataVersion((current) => current + 1);
    } finally {
      setRefreshing(false);
    }
  };

  const refreshOrders = async () => {
    if (refreshing) return;
    try {
      await refreshAdminData();
      notify("success", "Datos, pedidos, cartera, compras y catálogo actualizados.");
    } catch (error) {
      notify("error", errorMessage(error));
    }
  };

  const addPaymentAccount = async () => {
    if (accountBusy) return;
    setAccountBusy(true);
    try {
      await apiFetch("/api/admin/payment-accounts", { method: "POST", body: JSON.stringify(accountDraft) });
      await refreshAdminData();
      setAccountDraft({ name: "", method: accountDraft.method, detail: "" });
      notify("success", "Cuenta de cobro agregada.");
    } catch (error) {
      notify("error", errorMessage(error));
    } finally {
      setAccountBusy(false);
    }
  };

  const removePaymentAccount = async (account: PaymentAccount) => {
    if (!window.confirm(`¿Eliminar la cuenta de cobro «${account.name}»? Solo es posible si no tiene pagos asociados.`)) {
      return;
    }
    try {
      await apiFetch(`/api/admin/payment-accounts/${account.id}`, { method: "DELETE" });
      await refreshAdminData();
      notify("success", "Cuenta de cobro eliminada.");
    } catch (error) {
      notify("error", errorMessage(error));
    }
  };

  const handleOrderAction = async (order: OrderRecord, action: "confirm" | "deliver" | "cancel") => {
    if (busyOrder) return;
    if (
      action === "cancel" &&
      !window.confirm(
        order.status === "confirmed"
          ? "¿Cancelar este pedido confirmado? Las unidades volverán al inventario."
          : "¿Cancelar este pedido pendiente? Esta acción no se puede deshacer.",
      )
    ) {
      return;
    }
    setBusyOrder(order.code);
    try {
      const result = await apiFetch<{ ok: true; order: OrderRecord; products: Product[] }>(
        `/api/admin/orders/${order.code}`,
        { method: "PATCH", body: JSON.stringify({ action }) },
      );
      setOrders((current) => current.map((item) => (item.code === order.code ? result.order : item)));
      setProducts(result.products);
      notify(
        "success",
        action === "confirm"
          ? `${order.code} confirmado. El stock fue descontado.`
          : action === "deliver"
            ? `${order.code} marcado como entregado.`
            : `${order.code} fue cancelado${order.status === "confirmed" ? " y el stock fue repuesto" : ""}.`,
      );
    } catch (error) {
      notify("error", errorMessage(error));
    } finally {
      setBusyOrder(null);
    }
  };

  const logout = async () => {
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } finally {
      router.replace("/admin/login");
      router.refresh();
    }
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: LucideIcon }> = [
    { id: "overview", label: "Resumen", icon: LayoutDashboard },
    { id: "orders", label: "Pedidos", icon: ShoppingBag },
    { id: "customers", label: "Clientes", icon: Users },
    { id: "reports", label: "Informes", icon: BarChart3 },
    { id: "products", label: "Productos", icon: Package },
    { id: "categories", label: "Categorías", icon: FolderTree },
    { id: "purchases", label: "Compras", icon: Truck },
    { id: "settings", label: "Ajustes", icon: Settings },
  ];
  const tabTitles: Record<AdminTab, { title: string; lead: string }> = {
    overview: { title: "Hola, Azul.", lead: "Esto es lo que está pasando hoy en tu tienda." },
    products: { title: "Tu colección.", lead: "Crea, edita y publica las fragancias que ven tus clientes." },
    categories: { title: "Categorías.", lead: "Organiza tu catálogo en categorías y subcategorías." },
    purchases: { title: "Compras.", lead: "Registra mercancía de proveedores y actualiza stock y costos." },
    orders: { title: "Pedidos.", lead: "Confirma pedidos, descuenta stock y acompáñalos hasta la entrega." },
    customers: { title: "Tus clientes.", lead: "Cartera, abonos e historial de compras en un solo lugar." },
    reports: { title: "Informes.", lead: "Ventas, cobros y cartera por período con fechas flexibles." },
    settings: { title: "Ajustes de la tienda.", lead: "Define el WhatsApp, los anuncios y las cuentas donde entra el dinero." },
  };

  return (
    <div className="adminShell">
      <aside className="adminSidebar">
        <a className="adminSideBrand" href="/admin">
          <img src="/logo-azul-light.png" alt="" width={240} height={268} />
          <span>
            <b>Perfumería Azul</b>
            <small>Administración</small>
          </span>
        </a>
        <nav className="adminNav" aria-label="Secciones de administración">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                type="button"
                key={item.id}
                className={tab === item.id ? "isActive" : ""}
                onClick={() => setTab(item.id)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {item.id === "orders" && pendingOrders > 0 && <i aria-hidden="true">{pendingOrders}</i>}
              </button>
            );
          })}
        </nav>
        <div className="adminSideFooter">
          <a href="/" target="_blank" rel="noopener noreferrer">
            <ExternalLink size={16} /> Ver tienda
          </a>
          <button type="button" onClick={logout}>
            <LogOut size={16} /> Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="adminContent">
        <header className="adminTopbar">
          <div>
            <span className="adminTopKicker">PANEL DE ADMINISTRACIÓN</span>
            <h1>{tabTitles[tab].title}</h1>
            <p>{tabTitles[tab].lead}</p>
          </div>
          <div className="adminTopActions">
            <span className="adminLiveBadge">
              <i /> {storageReady ? "Datos conectados" : "Sin conexión de datos"}
            </span>
            <button type="button" className="adminGhostBtn" onClick={refreshOrders} disabled={refreshing}>
              <RefreshCw size={15} className={refreshing ? "isSpinning" : ""} /> Actualizar
            </button>
          </div>
        </header>

        <div className="adminMain">
          {notice && (
            <div className={`adminNotice ${notice.kind === "success" ? "isSuccess" : "isError"}`} role="status">
              {notice.kind === "success" ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
              <span>{notice.text}</span>
              <button type="button" onClick={() => setNotice(null)} aria-label="Cerrar aviso">
                <X size={15} />
              </button>
            </div>
          )}
          {(initialError || !storageReady) && (
            <div className="adminWarning" role="alert">
              <AlertTriangle size={18} />
              <p>
                {initialError ||
                  "El almacenamiento de datos no está conectado. Los cambios no se guardarán hasta configurar Blob."}
              </p>
            </div>
          )}

          {tab === "overview" && (
            <section className="adminTabPanel" aria-label="Resumen de la tienda">
              <div className="adminStatsGrid">
                <article className="adminStatCard">
                  <div className="adminStatTop">
                    <span>Productos publicados</span>
                    <div className="adminStatIcon blue"><Package size={18} /></div>
                  </div>
                  <strong>{activeProducts}<small> / {products.length}</small></strong>
                  <p>fragancias visibles en la tienda</p>
                </article>
                <article className="adminStatCard">
                  <div className="adminStatTop">
                    <span>Unidades en inventario</span>
                    <div className="adminStatIcon gold"><TrendingUp size={18} /></div>
                  </div>
                  <strong>{totalStock.toLocaleString("es-CO")}</strong>
                  <p>suma de todas las presentaciones</p>
                </article>
                <article className="adminStatCard">
                  <div className="adminStatTop">
                    <span>Pedidos pendientes</span>
                    <div className="adminStatIcon rose"><Clock size={18} /></div>
                  </div>
                  <strong>{pendingOrders}</strong>
                  <p>{pendingOrders === 0 ? "todo al día" : "esperando tu confirmación"}</p>
                </article>
                <article className="adminStatCard">
                  <div className="adminStatTop">
                    <span>Ventas confirmadas</span>
                    <div className="adminStatIcon green"><CheckCircle2 size={18} /></div>
                  </div>
                  <strong>{formatPrice(confirmedRevenue)}</strong>
                  <p>pedidos confirmados y entregados</p>
                </article>
              </div>

              <div className="adminOverviewGrid">
                <section className="adminPanel">
                  <div className="adminPanelHead">
                    <div>
                      <span>ÚLTIMOS MOVIMIENTOS</span>
                      <h2>Pedidos recientes</h2>
                    </div>
                    <button type="button" className="adminTextBtn" onClick={() => setTab("orders")}>
                      Ver todos <ExternalLink size={14} />
                    </button>
                  </div>
                  {recentOrders.length === 0 ? (
                    <div className="adminEmptySmall">
                      <ShoppingBag size={25} />
                      <p>Aún no hay pedidos registrados desde la tienda.</p>
                      <button type="button" className="adminOutlineBtn" onClick={() => setTab("orders")}>
                        Ir a pedidos
                      </button>
                    </div>
                  ) : (
                    <div className="adminTableWrap">
                      <table className="adminTable">
                        <thead>
                          <tr>
                            <th>Pedido</th>
                            <th>Cliente</th>
                            <th>Estado</th>
                            <th>Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {recentOrders.map((order) => (
                            <tr key={order.code}>
                              <td>
                                <b>{order.code}</b>
                                <small>{formatDate(order.createdAt)}</small>
                              </td>
                              <td>{order.customer.name}</td>
                              <td><span className={`adminStatus status-${order.status}`}>{STATUS_LABELS[order.status]}</span></td>
                              <td><b>{formatPrice(order.total)}</b></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>

                <section className="adminPanel">
                  <div className="adminPanelHead">
                    <div>
                      <span>PARA REVISAR</span>
                      <h2>Stock bajo</h2>
                    </div>
                    <button type="button" className="adminTextBtn" onClick={() => setTab("products")}>
                      Gestionar <ExternalLink size={14} />
                    </button>
                  </div>
                  {lowStock.length === 0 ? (
                    <div className="adminEmptySmall">
                      <CheckCircle2 size={25} />
                      <p>Todo tu inventario está por encima de 3 unidades.</p>
                    </div>
                  ) : (
                    <div className="adminLowStockList">
                      {lowStock.map(({ product, option }) => (
                        <div key={`${product.id}-${option.id}`}>
                          <span className="adminLowThumb" style={{ background: product.tone.background }}>
                            <img src={product.image} alt="" />
                          </span>
                          <span>
                            <b>{product.name}</b>
                            <small>{option.label}</small>
                          </span>
                          <em className={option.stock === 0 ? "isOut" : ""}>{option.stock} und.</em>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              <div className="adminQuickGrid">
                <button type="button" className="adminQuickCard" onClick={openNewProduct}>
                  <div className="adminQuickIcon"><Plus size={21} /></div>
                  <span><b>Agregar una fragancia</b><small>Publica un nuevo producto en minutos.</small></span>
                  <ExternalLink size={16} />
                </button>
                <button type="button" className="adminQuickCard" onClick={() => setTab("settings")}>
                  <div className="adminQuickIcon"><MessageCircle size={21} /></div>
                  <span>
                    <b>{settings.whatsappNumber ? "WhatsApp conectado" : "Configura tu WhatsApp"}</b>
                    <small>
                      {settings.whatsappNumber
                        ? "Los pedidos ya pueden llegar directo a tu chat."
                        : "Aún no hay un número que reciba los pedidos."}
                    </small>
                  </span>
                  <ExternalLink size={16} />
                </button>
                <button type="button" className="adminQuickCard" onClick={() => setTab("customers")}>
                  <div className="adminQuickIcon"><Wallet size={21} /></div>
                  <span>
                    <b>Cartera por cobrar</b>
                    <small>
                      {totalReceivable > 0
                        ? `${formatPrice(totalReceivable)} pendientes de cobro.`
                        : "Sin saldos pendientes. Todo está al día."}
                    </small>
                  </span>
                  <ExternalLink size={16} />
                </button>
              </div>
            </section>
          )}

          {tab === "products" && (
            <section className="adminTabPanel" aria-label="Catálogo de productos">
              <div className="adminSectionHead">
                <div>
                  <h2>Catálogo</h2>
                  <p>{products.length} {products.length === 1 ? "producto" : "productos"} · {activeProducts} publicados</p>
                </div>
                <button type="button" className="adminPrimaryBtn" onClick={openNewProduct}>
                  <Plus size={17} /> Nuevo producto
                </button>
              </div>
              <div className="adminToolbar">
                <label className="adminSearch">
                  <Search size={17} />
                  <span className="srOnly">Buscar producto</span>
                  <input
                    value={productQuery}
                    onChange={(event) => setProductQuery(event.target.value)}
                    placeholder="Buscar por nombre, familia o concentración..."
                  />
                  {productQuery && (
                    <button type="button" onClick={() => setProductQuery("")} aria-label="Limpiar búsqueda">
                      <X size={14} />
                    </button>
                  )}
                </label>
                <span className="adminToolbarCount">{filteredProducts.length} resultados</span>
              </div>
              {filteredProducts.length === 0 ? (
                <div className="adminEmpty">
                  <Package size={30} />
                  <h3>No hay productos para mostrar.</h3>
                  <p>Crea tu primera fragancia o limpia la búsqueda.</p>
                  <button type="button" className="adminPrimaryBtn" onClick={openNewProduct}>
                    <Plus size={16} /> Nuevo producto
                  </button>
                </div>
              ) : (
                <div className="adminProductList">
                  {filteredProducts.map((product, index) => {
                    const stock = product.options.reduce((sum, option) => sum + option.stock, 0);
                    const isActive = product.active !== false;
                    return (
                      <article className={`adminProductRow ${isActive ? "" : "isHidden"}`} key={product.id}>
                        <div className="adminProductThumb" style={{ background: product.tone.background }}>
                          <img src={product.image} alt="" />
                        </div>
                        <div className="adminProductMain">
                          <span>
                            {FAMILY_LABELS[product.family]} <i>·</i> {product.concentration}
                            {!isActive && <em className="adminHiddenTag">Oculto</em>}
                          </span>
                          <h3>{product.name}</h3>
                          <p>{product.olfactiveFamily} · {product.options.map((option) => option.label).join(" / ")}</p>
                        </div>
                        <div className="adminProductStock">
                          <small>INVENTARIO</small>
                          <b className={stock <= 3 ? "isLow" : ""}>{stock} und.</b>
                        </div>
                        <div className="adminProductPrice">
                          <small>DESDE</small>
                          <b>{formatPrice(getLowestPrice(product))}</b>
                        </div>
                        <div className="adminRowActions">
                          <button
                            type="button"
                            className="adminIconBtn"
                            onClick={() => toggleProductActive(product)}
                            aria-label={isActive ? `Ocultar ${product.name}` : `Publicar ${product.name}`}
                            title={isActive ? "Ocultar de la tienda" : "Publicar en la tienda"}
                          >
                            {isActive ? <Eye size={17} /> : <EyeOff size={17} />}
                          </button>
                          <button
                            type="button"
                            className="adminIconBtn"
                            onClick={() => openEditProduct(product, index)}
                            aria-label={`Editar ${product.name}`}
                            title="Editar producto"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            className="adminIconBtn isDanger"
                            onClick={() => deleteProduct(product)}
                            aria-label={`Eliminar ${product.name}`}
                            title="Eliminar producto"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {tab === "orders" && (
            <section className="adminTabPanel" aria-label="Pedidos">
              <div className="adminSectionHead">
                <div>
                  <h2>Pedidos</h2>
                  <p>Los pedidos nuevos aparecen como pendientes. Al confirmarlos se descuenta el stock elegido.</p>
                </div>
                <button type="button" className="adminGhostBtn" onClick={refreshOrders} disabled={refreshing}>
                  <RefreshCw size={15} className={refreshing ? "isSpinning" : ""} /> Actualizar
                </button>
              </div>
              <div className="adminFilterTabs" role="group" aria-label="Filtrar pedidos por estado">
                {(["all", "pending", "confirmed", "delivered", "cancelled"] as const).map((status) => {
                  const count = status === "all" ? orders.length : orders.filter((order) => order.status === status).length;
                  return (
                    <button
                      type="button"
                      key={status}
                      className={orderFilter === status ? "isActive" : ""}
                      onClick={() => setOrderFilter(status)}
                    >
                      {status === "all" ? "Todos" : STATUS_LABELS[status]} <sup>{count}</sup>
                    </button>
                  );
                })}
              </div>
              {filteredOrders.length === 0 ? (
                <div className="adminEmpty">
                  <ShoppingBag size={30} />
                  <h3>No hay pedidos en esta vista.</h3>
                  <p>Cuando un cliente prepare su pedido desde la tienda, aparecerá aquí con todos sus datos.</p>
                </div>
              ) : (
                <div className="adminOrderList">
                  {filteredOrders.map((order) => {
                    const isBusy = busyOrder === order.code;
                    return (
                      <article className={`adminOrderCard order-${order.status}`} key={order.code}>
                        <header className="adminOrderHead">
                          <div>
                            <span className={`adminStatus status-${order.status}`}>{STATUS_LABELS[order.status]}</span>
                            <h3>{order.code}</h3>
                            <small><Clock size={13} /> {formatDate(order.createdAt)}</small>
                          </div>
                          <strong>{formatPrice(order.total)}</strong>
                        </header>
                        <div className="adminOrderBody">
                          <div className="adminOrderCustomer">
                            <span>DATOS DE ENTREGA</span>
                            <b>{order.customer.name}</b>
                            <p><MessageCircle size={13} /> {order.customer.phone}</p>
                            {order.customer.identificationNumber && (
                              <p>
                                {order.customer.identificationType === "nit" ? "NIT" : "Cédula"}: {order.customer.identificationNumber}
                              </p>
                            )}
                            <p>{order.customer.city} · {order.customer.address}</p>
                            {order.customer.notes && <p className="adminOrderNotes">“{order.customer.notes}”</p>}
                          </div>
                          <div className="adminOrderItems">
                            <span>FRAGANCIAS</span>
                            {order.items.map((item) => (
                              <div key={`${order.code}-${item.productId}-${item.optionId}`}>
                                <p><b>{item.productName}</b><small>{item.optionLabel}</small></p>
                                <span>{item.quantity} × {formatPrice(item.unitPrice)}</span>
                                <b>{formatPrice(item.lineTotal)}</b>
                              </div>
                            ))}
                          </div>
                        </div>
                        {(order.status === "pending" || order.status === "confirmed") && (
                          <footer className="adminOrderActions">
                            {order.status === "pending" && (
                              <button
                                type="button"
                                className="adminPrimaryBtn"
                                onClick={() => handleOrderAction(order, "confirm")}
                                disabled={isBusy}
                              >
                                {isBusy ? <Loader2 size={15} className="isSpinning" /> : <CheckCircle2 size={15} />}
                                Confirmar y descontar stock
                              </button>
                            )}
                            {order.status === "confirmed" && (
                              <button
                                type="button"
                                className="adminPrimaryBtn"
                                onClick={() => handleOrderAction(order, "deliver")}
                                disabled={isBusy}
                              >
                                {isBusy ? <Loader2 size={15} className="isSpinning" /> : <Truck size={15} />}
                                Marcar como entregado
                              </button>
                            )}
                            <button
                              type="button"
                              className="adminDangerBtn"
                              onClick={() => handleOrderAction(order, "cancel")}
                              disabled={isBusy}
                            >
                              <Ban size={15} /> {order.status === "confirmed" ? "Cancelar y reponer stock" : "Cancelar pedido"}
                            </button>
                          </footer>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {tab === "customers" && (
            <AdminCustomersPanel
              customers={customers}
              orders={orders}
              payments={payments}
              accounts={paymentAccounts}
              onRefresh={refreshAdminData}
              notify={notify}
            />
          )}

          {tab === "reports" && (
            <AdminReportsPanel
              key={dataVersion}
              onOpenCustomers={() => setTab("customers")}
              onOpenProducts={() => setTab("products")}
            />
          )}

          {tab === "categories" && (
            <AdminCategoriesPanel
              categories={categories}
              subcategories={subcategories}
              products={products}
              onRefresh={refreshAdminData}
              notify={notify}
            />
          )}

          {tab === "purchases" && (
            <AdminPurchasesPanel
              products={products}
              purchases={purchases}
              notify={notify}
              onRefresh={refreshAdminData}
            />
          )}

          {tab === "settings" && (
            <section className="adminTabPanel" aria-label="Ajustes de la tienda">
              <div className="adminSettingsGrid">
                <form className="adminPanel adminSettingsForm" onSubmit={saveSettings}>
                  <div className="adminPanelHead">
                    <div>
                      <span>CONFIGURACIÓN DE LA TIENDA</span>
                      <h2>Pedidos y portada</h2>
                    </div>
                  </div>
                  <div className="adminSettingBlock">
                    <div className="adminSettingIntro">
                      <div className="adminQuickIcon"><MessageCircle size={21} /></div>
                      <div>
                        <h3>WhatsApp para pedidos</h3>
                        <p>Los mensajes de pedido se abrirán directamente en este número. Usa el formato internacional sin espacios ni símbolos.</p>
                      </div>
                    </div>
                    <label className="adminField">
                      Número de WhatsApp
                      <input
                        value={settingsDraft.whatsappNumber}
                        onChange={(event) =>
                          setSettingsDraft((current) => ({ ...current, whatsappNumber: event.target.value }))
                        }
                        placeholder="573001234567"
                        inputMode="tel"
                      />
                      <small>Ejemplo Colombia: 57 + número de 10 dígitos. Déjalo vacío para que el cliente elija el contacto en WhatsApp.</small>
                    </label>
                  </div>
                  <div className="adminSettingBlock">
                    <div className="adminSettingIntro">
                      <div className="adminQuickIcon"><ImageIcon size={21} /></div>
                      <div>
                        <h3>Barra de anuncios</h3>
                        <p>Estos tres mensajes aparecen en la franja superior de la tienda.</p>
                      </div>
                    </div>
                    <div className="adminAnnouncementGrid">
                      {([0, 1, 2] as const).map((index) => (
                        <label className="adminField" key={index}>
                          Mensaje {index + 1}
                          <input
                            value={settingsDraft.announcement[index]}
                            onChange={(event) => {
                              const value = event.target.value;
                              setSettingsDraft((current) => {
                                const announcement = [...current.announcement] as SettingsDraft["announcement"];
                                announcement[index] = value;
                                return { ...current, announcement };
                              });
                            }}
                            maxLength={120}
                          />
                        </label>
                      ))}
                    </div>
                    <div className="adminAnnouncementPreview">
                      <span>VISTA PREVIA</span>
                      <div>
                        <b>{settingsDraft.announcement[0] || "Mensaje 1"}</b><i>✦</i>
                        <b>{settingsDraft.announcement[1] || "Mensaje 2"}</b><i>✦</i>
                        <b>{settingsDraft.announcement[2] || "Mensaje 3"}</b>
                      </div>
                    </div>
                  </div>
                  <div className="adminSettingBlock">
                    <div className="adminSettingIntro">
                      <div className="adminQuickIcon"><Wallet size={21} /></div>
                      <div>
                        <h3>Cuentas de cobro</h3>
                        <p>Registra la caja, Nequi o cuenta bancaria donde entra el dinero. Luego podrás elegirla al registrar cada abono en Clientes.</p>
                      </div>
                    </div>
                    <div className="adminAccountList">
                      {paymentAccounts.length === 0 ? (
                        <p className="adminHintText">Aún no hay cuentas de cobro. Agrega la primera aquí abajo.</p>
                      ) : paymentAccounts.map((account) => (
                        <div key={account.id}>
                          <span>
                            <b>{account.name}</b>
                            <small>{PAYMENT_METHOD_LABELS[account.method]}{account.detail ? ` · ${account.detail}` : ""}</small>
                          </span>
                          <button
                            type="button"
                            className="adminIconBtn isDanger"
                            onClick={() => removePaymentAccount(account)}
                            aria-label={`Eliminar cuenta ${account.name}`}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                    <div className="adminAccountForm">
                      <label className="adminField">
                        Nombre de la cuenta
                        <input
                          value={accountDraft.name}
                          onChange={(event) => setAccountDraft({ ...accountDraft, name: event.target.value })}
                          placeholder="Caja principal / Nequi Azul"
                        />
                      </label>
                      <label className="adminField">
                        Método
                        <select
                          value={accountDraft.method}
                          onChange={(event) => setAccountDraft({ ...accountDraft, method: event.target.value as PaymentMethod })}
                        >
                          {PAYMENT_METHODS.map((method) => <option key={method} value={method}>{PAYMENT_METHOD_LABELS[method]}</option>)}
                        </select>
                      </label>
                      <label className="adminField">
                        Detalle
                        <input
                          value={accountDraft.detail}
                          onChange={(event) => setAccountDraft({ ...accountDraft, detail: event.target.value })}
                          placeholder="Nequi 300 123 4567 / Ahorros Bancolombia"
                        />
                      </label>
                      <button
                        type="button"
                        className="adminOutlineBtn"
                        onClick={addPaymentAccount}
                        disabled={accountBusy || accountDraft.name.trim().length < 2}
                      >
                        {accountBusy ? <Loader2 size={15} className="isSpinning" /> : <Plus size={15} />} Agregar cuenta
                      </button>
                    </div>
                  </div>
                  {settingsError && <p className="adminFormError" role="alert">{settingsError}</p>}
                  <div className="adminFormActions">
                    <button type="submit" className="adminPrimaryBtn" disabled={savingSettings}>
                      {savingSettings ? <Loader2 size={16} className="isSpinning" /> : <CheckCircle2 size={16} />}
                      {savingSettings ? "Guardando..." : "Guardar configuración"}
                    </button>
                  </div>
                </form>
                <aside className="adminPanel adminHelpPanel">
                  <span>CÓMO FUNCIONA</span>
                  <h2>Un pedido, tres pasos.</h2>
                  <ol>
                    <li><b>El cliente elige.</b><p>Arma su bolsa con las fragancias y presentaciones publicadas.</p></li>
                    <li><b>El pedido queda guardado.</b><p>Al completar sus datos, la tienda registra el pedido en un almacenamiento privado.</p></li>
                    <li><b>Tú confirmas desde aquí.</b><p>Al confirmarlo se descuenta el stock. El cliente recibe el resumen por WhatsApp.</p></li>
                  </ol>
                  <div className="adminHelpNote">
                    <AlertTriangle size={16} />
                    <p>Los pedidos con estado pendiente no descuentan inventario hasta que pulses «Confirmar».</p>
                  </div>
                </aside>
              </div>
            </section>
          )}
        </div>
      </div>

      {editing && (
        <div
          className="adminModalOverlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setEditing(null);
          }}
        >
          <form className="adminModal" onSubmit={saveProduct}>
            <header className="adminModalHead">
              <div>
                <span>{editingId ? "EDITAR PRODUCTO" : "NUEVO PRODUCTO"}</span>
                <h2>{editingId ? editing.name : "Crear una fragancia"}</h2>
              </div>
              <button type="button" className="adminIconBtn" onClick={() => setEditing(null)} disabled={saving} aria-label="Cerrar editor">
                <X size={20} />
              </button>
            </header>
            <div className="adminModalBody">
              <section className="adminFormSection">
                <h3>Información principal</h3>
                <div className="adminFormGrid">
                  <label className="adminField">
                    Nombre del producto <i>*</i>
                    <input value={editing.name} onChange={(event) => updateDraft({ name: event.target.value })} placeholder="Ej. Azul Nº 02" required />
                  </label>
                  <label className="adminField">
                    Concentración <i>*</i>
                    <input value={editing.concentration} onChange={(event) => updateDraft({ concentration: event.target.value })} placeholder="Eau de Parfum" required />
                  </label>
                  <label className="adminField">
                    Familia para filtros <i>*</i>
                    <select value={editing.family} onChange={(event) => updateDraft({ family: event.target.value as FamilyId })}>
                      {familyFilters.filter((item) => item.id !== "todos").map((item) => (
                        <option key={item.id} value={item.id}>{item.label}</option>
                      ))}
                    </select>
                  </label>
                  <label className="adminField">
                    Familia olfativa visible <i>*</i>
                    <input value={editing.olfactiveFamily} onChange={(event) => updateDraft({ olfactiveFamily: event.target.value })} placeholder="Cítrico · Marino · Amaderado" required />
                  </label>
                  <label className="adminField">
                    Categoría
                    <select
                      name="categoryId"
                      value={editing.categoryId}
                      onChange={(event) => {
                        const categoryId = event.target.value;
                        const firstSubcategory = subcategories.find((subcategory) => subcategory.categoryId === categoryId);
                        updateDraft({ categoryId, subcategoryId: firstSubcategory?.id ?? "" });
                      }}
                    >
                      <option value="">Sin categoría</option>
                      {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                    </select>
                  </label>
                  <label className="adminField">
                    Subcategoría
                    <select
                      name="subcategoryId"
                      value={editing.categoryId ? editing.subcategoryId : ""}
                      onChange={(event) => updateDraft({ subcategoryId: event.target.value })}
                      disabled={!editing.categoryId}
                    >
                      <option value="">{editing.categoryId ? "Sin subcategoría" : "Elige una categoría primero"}</option>
                      {subcategories
                        .filter((subcategory) => subcategory.categoryId === editing.categoryId)
                        .map((subcategory) => (
                          <option key={subcategory.id} value={subcategory.id}>{subcategory.name}</option>
                        ))}
                    </select>
                  </label>
                  <label className="adminField adminFieldFull">
                    Frase corta <i>*</i>
                    <input value={editing.tagline} onChange={(event) => updateDraft({ tagline: event.target.value })} placeholder="La calma después de la lluvia." required />
                  </label>
                  <label className="adminField adminFieldFull">
                    Descripción <i>*</i>
                    <textarea value={editing.description} onChange={(event) => updateDraft({ description: event.target.value })} placeholder="Cuenta la historia y las sensaciones de esta fragancia..." rows={4} required />
                  </label>
                </div>
              </section>

              <section className="adminFormSection">
                <h3>Pirámide olfativa <small>Separa cada nota con comas</small></h3>
                <div className="adminFormGrid adminFormGridThree">
                  <label className="adminField">
                    Notas de salida <i>*</i>
                    <textarea value={editing.notes.top} onChange={(event) => updateDraftNotes("top", event.target.value)} placeholder="Bergamota, pimienta rosa" rows={2} required />
                  </label>
                  <label className="adminField">
                    Notas de corazón <i>*</i>
                    <textarea value={editing.notes.heart} onChange={(event) => updateDraftNotes("heart", event.target.value)} placeholder="Violeta, romero" rows={2} required />
                  </label>
                  <label className="adminField">
                    Notas de fondo <i>*</i>
                    <textarea value={editing.notes.base} onChange={(event) => updateDraftNotes("base", event.target.value)} placeholder="Cedro, ámbar blanco" rows={2} required />
                  </label>
                </div>
              </section>

              <section className="adminFormSection">
                <div className="adminFormSectionHead">
                  <h3>Presentaciones, precios y costos</h3>
                  <button type="button" className="adminOutlineBtn" onClick={addOption}>
                    <Plus size={15} /> Añadir presentación
                  </button>
                </div>
                <div className="adminOptionList">
                  {editing.options.map((option, index) => (
                    <div className="adminOptionRow" key={option.id}>
                      <label className="adminField">
                        Presentación {index + 1}
                        <input value={option.label} onChange={(event) => updateOption(option.id, { label: event.target.value })} placeholder="100 ml" required />
                      </label>
                      <label className="adminField">
                        Precio COP
                        <input value={option.price} onChange={(event) => updateOption(option.id, { price: event.target.value })} type="number" min={0} step={100} placeholder="219000" required />
                      </label>
                      <label className="adminField">
                        Costo COP <small>Opcional</small>
                        <input value={option.cost} onChange={(event) => updateOption(option.id, { cost: event.target.value })} type="number" min={0} step={100} placeholder="Para calcular ganancia" />
                      </label>
                      <label className="adminField">
                        Stock
                        <input value={option.stock} onChange={(event) => updateOption(option.id, { stock: event.target.value })} type="number" min={0} step={1} placeholder="10" required />
                      </label>
                      <button
                        type="button"
                        className="adminIconBtn isDanger"
                        onClick={() => removeOption(option.id)}
                        disabled={editing.options.length <= 1}
                        aria-label={`Eliminar presentación ${index + 1}`}
                        title="Eliminar presentación"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
                <small className="adminOptionHint">El costo es opcional. Si lo registras, los informes podrán calcular el costo de ventas y la ganancia bruta.</small>
              </section>

              <section className="adminFormSection">
                <h3>Imagen del producto</h3>
                <div className="adminImageEditor">
                  <div className="adminImagePreview" style={{ background: editing.background }}>
                    <img src={editing.image || "/logo-azul.png"} alt="Vista previa del producto" />
                  </div>
                  <div className="adminImageFields">
                    <label className="adminField">
                      URL de la imagen <i>*</i>
                      <input value={editing.image} onChange={(event) => updateDraft({ image: event.target.value })} placeholder="https://... o /products/..." required />
                    </label>
                    <label className="adminField">
                      Texto alternativo <i>*</i>
                      <input value={editing.imageAlt} onChange={(event) => updateDraft({ imageAlt: event.target.value })} placeholder="Describe la imagen para accesibilidad" required />
                    </label>
                    <label className={`adminUploadBtn ${uploading ? "isBusy" : ""}`}>
                      {uploading ? <Loader2 size={15} className="isSpinning" /> : <Upload size={15} />}
                      {uploading ? "Subiendo imagen..." : "Subir una foto"}
                      <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={uploadImage} disabled={uploading} />
                    </label>
                    <small>JPG, PNG, WebP o AVIF. Máximo 4 MB. La foto se publica en el almacenamiento de imágenes de la tienda.</small>
                  </div>
                </div>
              </section>

              <section className="adminFormSection">
                <h3>Apariencia y ficha olfativa</h3>
                <div className="adminFormGrid">
                  <div className="adminColorFields">
                    <label className="adminField">
                      Fondo de la tarjeta
                      <span className="adminColorInput">
                        <input type="color" value={editing.background} onChange={(event) => updateDraft({ background: event.target.value })} aria-label="Color de fondo de la tarjeta" />
                        <code>{editing.background}</code>
                      </span>
                    </label>
                    <label className="adminField">
                      Acento de la ficha
                      <span className="adminColorInput">
                        <input type="color" value={editing.accent} onChange={(event) => updateDraft({ accent: event.target.value })} aria-label="Color de acento de la ficha" />
                        <code>{editing.accent}</code>
                      </span>
                    </label>
                  </div>
                  <label className="adminField">
                    Etiqueta destacada <small>Opcional</small>
                    <input value={editing.badge} onChange={(event) => updateDraft({ badge: event.target.value })} placeholder="Ej. Nueva / Para la noche" maxLength={80} />
                  </label>
                  <label className="adminField">
                    Preferencia del test olfativo
                    <select value={editing.quizMood} onChange={(event) => updateDraft({ quizMood: event.target.value as Product["quizMood"] })}>
                      {QUIZ_LABELS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                    </select>
                  </label>
                  <label className="adminField">
                    Orden de aparición
                    <input type="number" min={0} value={editing.sortOrder} onChange={(event) => updateDraft({ sortOrder: event.target.value })} />
                    <small>Los números menores aparecen primero.</small>
                  </label>
                  {([
                    ["intensity", "Intensidad"],
                    ["longevity", "Duración"],
                    ["trail", "Estela"],
                  ] as const).map(([field, label]) => (
                    <label className="adminField" key={field}>
                      {label} <small>1 a 5</small>
                      <select
                        value={editing[field]}
                        onChange={(event) => updateDraft({ [field]: Number(event.target.value) as Product["intensity"] })}
                      >
                        {[1, 2, 3, 4, 5].map((number) => <option key={number} value={number}>{number} / 5</option>)}
                      </select>
                    </label>
                  ))}
                </div>
                <div className="adminMomentPicker">
                  <span>Momentos de uso <i>*</i></span>
                  <div>
                    {([
                      ["dia", "Día a día"],
                      ["noche", "Noche y ocasiones especiales"],
                      ["ambos", "De la mañana a la noche"],
                    ] as const).map(([value, label]) => (
                      <label key={value} className={editing.moments.includes(value) ? "isChecked" : ""}>
                        <input type="checkbox" checked={editing.moments.includes(value)} onChange={() => toggleMoment(value)} />
                        {label}
                      </label>
                    ))}
                  </div>
                </div>
                <label className="adminCheckToggle">
                  <input type="checkbox" checked={editing.active} onChange={(event) => updateDraft({ active: event.target.checked })} />
                  <span><b>Publicar en la tienda</b><small>Si lo desmarcas, quedará guardado como borrador oculto.</small></span>
                </label>
              </section>
              {modalError && <p className="adminFormError" role="alert">{modalError}</p>}
            </div>
            <footer className="adminModalFoot">
              <button type="button" className="adminOutlineBtn" onClick={() => setEditing(null)} disabled={saving}>
                Cancelar
              </button>
              <button type="submit" className="adminPrimaryBtn" disabled={saving || uploading}>
                {saving ? <Loader2 size={16} className="isSpinning" /> : <CheckCircle2 size={16} />}
                {saving ? "Guardando..." : editingId ? "Guardar cambios" : "Crear producto"}
              </button>
            </footer>
          </form>
        </div>
      )}
    </div>
  );
}
