"use client";

import {
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Loader2,
  PackagePlus,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { formatPrice, type Product } from "@/lib/catalog";
import type { Purchase, PurchaseItem, PurchaseStatus } from "@/lib/store";

type PurchasesPanelProps = {
  products: Product[];
  purchases: Purchase[];
  notify: (kind: "success" | "error", text: string) => void;
  onRefresh: () => Promise<void>;
};

type PurchaseLineDraft = {
  lineKey: string;
  productId: string;
  optionId: string;
  quantity: string;
  unitCost: string;
};

type PurchaseDraft = {
  supplier: string;
  invoiceNumber: string;
  purchasedAt: string;
  notes: string;
  lines: PurchaseLineDraft[];
};

type PurchaseAction = "confirm" | "revert";

async function requestJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...options,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const data = (await response.json().catch(() => null)) as (T & { error?: string }) | null;
  if (response.status === 401) {
    window.location.href = "/admin/login";
    throw new Error("Tu sesión expiró. Inicia sesión nuevamente.");
  }
  if (!response.ok) throw new Error(data?.error || "No pudimos completar la operación.");
  return data as T;
}

function bogotaToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function formatPurchaseDate(value: string): string {
  if (!value) return "—";
  const date = new Date(`${value}T12:00:00.000-05:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeZone: "America/Bogota" }).format(date);
}

function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Bogota",
  }).format(date);
}

function statusOf(purchase: Purchase): { label: string; className: string } {
  if (purchase.status === "confirmed") return { label: "Confirmada", className: "confirmed" };
  if (purchase.revertedAt) return { label: "Revertida", className: "reverted" };
  return { label: "Borrador", className: "draft" };
}

function newLineKey(): string {
  return `line-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function lineForProduct(
  product: Product | undefined,
  existingLines: PurchaseLineDraft[] = [],
): PurchaseLineDraft | null {
  if (!product || product.options.length === 0) return null;
  const option =
    product.options.find(
      (candidate) => !existingLines.some((line) => line.productId === product.id && line.optionId === candidate.id),
    ) ?? product.options[0];
  return {
    lineKey: newLineKey(),
    productId: product.id,
    optionId: option.id,
    quantity: "1",
    unitCost: typeof option.cost === "number" ? String(option.cost) : "",
  };
}

function formatQuantity(quantity: number): string {
  return new Intl.NumberFormat("es-CO").format(quantity);
}

export default function AdminPurchasesPanel({ products, purchases, notify, onRefresh }: PurchasesPanelProps) {
  const [filter, setFilter] = useState<"all" | PurchaseStatus>("all");
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<PurchaseDraft | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const confirmed = purchases.filter((purchase) => purchase.status === "confirmed");
    return {
      confirmedCount: confirmed.length,
      confirmedTotal: confirmed.reduce((sum, purchase) => sum + purchase.total, 0),
      draftCount: purchases.filter((purchase) => purchase.status === "draft").length,
      suppliers: new Set(purchases.map((purchase) => purchase.supplier.trim().toLowerCase()).filter(Boolean)).size,
    };
  }, [purchases]);

  const filtered = useMemo(() => {
    const needle = query
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    return purchases.filter((purchase) => {
      if (filter !== "all" && purchase.status !== filter) return false;
      if (!needle) return true;
      const haystack = [
        purchase.number,
        purchase.supplier,
        purchase.invoiceNumber,
        purchase.notes,
        ...purchase.items.flatMap((item) => [item.productName, item.optionLabel]),
      ]
        .join(" ")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "");
      return haystack.includes(needle);
    });
  }, [filter, purchases, query]);

  const detailPurchase = detailId ? purchases.find((purchase) => purchase.id === detailId) ?? null : null;
  const draftTotal = draft
    ? draft.lines.reduce((sum, line) => sum + (Number(line.quantity) || 0) * (Number(line.unitCost) || 0), 0)
    : 0;

  const openNewPurchase = () => {
    const firstLine = lineForProduct(products[0]);
    if (!firstLine) {
      notify("error", "Primero crea al menos un producto con una presentación.");
      return;
    }
    setEditingId(null);
    setDraft({ supplier: "", invoiceNumber: "", purchasedAt: bogotaToday(), notes: "", lines: [firstLine] });
    setFormError(null);
  };

  const openEditPurchase = (purchase: Purchase) => {
    if (purchase.status !== "draft") {
      notify("error", "Solo se pueden editar compras en borrador.");
      return;
    }
    setEditingId(purchase.id);
    setDraft({
      supplier: purchase.supplier,
      invoiceNumber: purchase.invoiceNumber,
      purchasedAt: purchase.purchasedAt,
      notes: purchase.notes,
      lines: purchase.items.map((item) => ({
        lineKey: newLineKey(),
        productId: item.productId,
        optionId: item.optionId,
        quantity: String(item.quantity),
        unitCost: String(item.unitCost),
      })),
    });
    setFormError(null);
  };

  const addLine = () => {
    if (!draft) return;
    const nextLine =
      products
        .map((product) => lineForProduct(product, draft.lines))
        .find((candidate): candidate is PurchaseLineDraft => Boolean(candidate)) ?? null;
    if (!nextLine) {
      setFormError("No hay más presentaciones distintas para agregar.");
      return;
    }
    setDraft({ ...draft, lines: [...draft.lines, nextLine] });
    setFormError(null);
  };

  const removeLine = (lineKey: string) => {
    setDraft((current) =>
      current && current.lines.length > 1
        ? { ...current, lines: current.lines.filter((line) => line.lineKey !== lineKey) }
        : current,
    );
  };

  const changeProduct = (lineKey: string, productId: string) => {
    setDraft((current) => {
      if (!current) return current;
      const product = products.find((item) => item.id === productId);
      const option = product?.options[0];
      return {
        ...current,
        lines: current.lines.map((line) =>
          line.lineKey === lineKey
            ? {
                ...line,
                productId,
                optionId: option?.id ?? "",
                unitCost: typeof option?.cost === "number" ? String(option.cost) : "",
              }
            : line,
        ),
      };
    });
  };

  const changeOption = (lineKey: string, optionId: string) => {
    setDraft((current) => {
      if (!current) return current;
      const line = current.lines.find((item) => item.lineKey === lineKey);
      const option = products.find((item) => item.id === line?.productId)?.options.find((item) => item.id === optionId);
      return {
        ...current,
        lines: current.lines.map((item) =>
          item.lineKey === lineKey
            ? {
                ...item,
                optionId,
                unitCost: typeof option?.cost === "number" ? String(option.cost) : "",
              }
            : item,
        ),
      };
    });
  };

  const updateLine = (lineKey: string, patch: Partial<Pick<PurchaseLineDraft, "quantity" | "unitCost">>) => {
    setDraft((current) =>
      current
        ? { ...current, lines: current.lines.map((line) => (line.lineKey === lineKey ? { ...line, ...patch } : line)) }
        : current,
    );
  };

  const savePurchase = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft || saving) return;
    setFormError(null);
    const lines: Array<{ productId: string; optionId: string; quantity: number; unitCost: number }> = [];
    for (let index = 0; index < draft.lines.length; index++) {
      const line = draft.lines[index];
      const product = products.find((item) => item.id === line.productId);
      const option = product?.options.find((item) => item.id === line.optionId);
      if (!product || !option) {
        setFormError(`La línea ${index + 1} tiene un producto o presentación que ya no existe.`);
        return;
      }
      const quantity = Number(line.quantity);
      const unitCost = Number(line.unitCost);
      if (!line.quantity.trim() || !Number.isInteger(quantity) || quantity < 1) {
        setFormError(`La cantidad de la línea ${index + 1} debe ser un entero mayor que cero.`);
        return;
      }
      if (!line.unitCost.trim() || !Number.isInteger(unitCost) || unitCost < 0) {
        setFormError(`El costo unitario de la línea ${index + 1} debe ser un entero mayor o igual a cero.`);
        return;
      }
      lines.push({ productId: line.productId, optionId: line.optionId, quantity, unitCost });
    }
    setSaving(true);
    try {
      const payload = {
        supplier: draft.supplier,
        invoiceNumber: draft.invoiceNumber,
        purchasedAt: draft.purchasedAt,
        notes: draft.notes,
        items: lines,
      };
      if (editingId) {
        await requestJson(`/api/admin/purchases/${editingId}`, { method: "PUT", body: JSON.stringify(payload) });
      } else {
        await requestJson("/api/admin/purchases", { method: "POST", body: JSON.stringify(payload) });
      }
      await onRefresh();
      notify("success", editingId ? "Compra en borrador actualizada." : "Compra guardada como borrador.");
      setDraft(null);
      setEditingId(null);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "No pudimos guardar la compra.");
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (purchase: Purchase, action: PurchaseAction) => {
    if (busyId) return;
    const message =
      action === "confirm"
        ? `¿Confirmar la compra ${purchase.number} de ${purchase.supplier}? Se sumarán las cantidades al stock y se actualizará el costo de cada presentación.`
        : `¿Revertir la compra ${purchase.number}? Se descontarán las cantidades del stock y se restaurará el costo anterior cuando corresponda.`;
    if (!window.confirm(message)) return;
    setBusyId(purchase.id);
    try {
      const result = await requestJson<{ ok: true; purchase: Purchase }>(`/api/admin/purchases/${purchase.id}`, {
        method: "PATCH",
        body: JSON.stringify({ action }),
      });
      await onRefresh();
      notify(
        "success",
        action === "confirm"
          ? `Compra ${result.purchase.number} confirmada. El stock y los costos fueron actualizados.`
          : `Compra ${result.purchase.number} revertida. Se restauraron el stock y el costo anterior cuando correspondía.`,
      );
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "No pudimos cambiar el estado de la compra.");
    } finally {
      setBusyId(null);
    }
  };

  const removePurchase = async (purchase: Purchase) => {
    if (busyId) return;
    if (!window.confirm(`¿Eliminar el borrador de compra ${purchase.number}? Esta acción no se puede deshacer.`)) return;
    setBusyId(purchase.id);
    try {
      await requestJson(`/api/admin/purchases/${purchase.id}`, { method: "DELETE" });
      await onRefresh();
      if (detailId === purchase.id) setDetailId(null);
      notify("success", "Borrador de compra eliminado.");
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "No pudimos eliminar la compra.");
    } finally {
      setBusyId(null);
    }
  };

  const renderItemRow = (item: PurchaseItem, index: number) => (
    <div key={`${item.productId}-${item.optionId}-${index}`}>
      <span>
        <b>{item.productName}</b>
        <small>{item.optionLabel}</small>
      </span>
      <em>{formatQuantity(item.quantity)} u</em>
      <span className="adminPurchaseItemCost">{formatPrice(item.unitCost)} c/u</span>
      <strong>{formatPrice(item.lineTotal)}</strong>
    </div>
  );

  return (
    <section className="adminTabPanel" aria-label="Compras y proveedores">
      <div className="adminSectionHead">
        <div>
          <h2>Compras y proveedores</h2>
          <p>Registra las compras de mercancía. Al confirmarlas se suma stock y se actualiza el costo de cada presentación.</p>
        </div>
        <button type="button" className="adminPrimaryBtn" onClick={openNewPurchase}>
          <Plus size={16} /> Nueva compra
        </button>
      </div>

      <div className="adminStatsGrid">
        <article className="adminStatCard">
          <div className="adminStatTop">
            <span>Compras confirmadas</span>
            <div className="adminStatIcon green"><ClipboardList size={18} /></div>
          </div>
          <strong>{stats.confirmedCount}</strong>
          <p>ingresos de mercancía confirmados</p>
        </article>
        <article className="adminStatCard">
          <div className="adminStatTop">
            <span>Valor comprado</span>
            <div className="adminStatIcon gold"><Truck size={18} /></div>
          </div>
          <strong>{formatPrice(stats.confirmedTotal)}</strong>
          <p>inversión en mercancía confirmada</p>
        </article>
        <article className="adminStatCard">
          <div className="adminStatTop">
            <span>Borradores</span>
            <div className="adminStatIcon blue"><Pencil size={18} /></div>
          </div>
          <strong>{stats.draftCount}</strong>
          <p>compras pendientes por confirmar</p>
        </article>
        <article className="adminStatCard">
          <div className="adminStatTop">
            <span>Proveedores</span>
            <div className="adminStatIcon rose"><PackagePlus size={18} /></div>
          </div>
          <strong>{stats.suppliers}</strong>
          <p>proveedores registrados en compras</p>
        </article>
      </div>

      <div className="adminPanel adminPurchasePanel">
        <div className="adminCustomerToolbar">
          <label className="adminSearch">
            <Search size={17} />
            <span className="srOnly">Buscar compra</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por proveedor, número, factura o producto..."
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label="Limpiar búsqueda de compras">
                <X size={14} />
              </button>
            )}
          </label>
          <div className="adminFilterTabs" role="group" aria-label="Filtrar compras por estado">
            {([
              ["all", `Todas ${purchases.length}`],
              ["draft", `Borradores ${purchases.filter((purchase) => purchase.status === "draft").length}`],
              ["confirmed", `Confirmadas ${purchases.filter((purchase) => purchase.status === "confirmed").length}`],
            ] as const).map(([value, label]) => (
              <button
                type="button"
                key={value}
                className={filter === value ? "isActive" : ""}
                onClick={() => setFilter(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="adminEmptySmall">
            <Truck size={27} />
            <p>
              {purchases.length === 0
                ? "Aún no hay compras registradas. Crea una compra para controlar tu inventario y tus costos."
                : "No hay compras con esa búsqueda o filtro."}
            </p>
          </div>
        ) : (
          <div className="adminPurchaseList">
            {filtered.map((purchase) => {
              const state = statusOf(purchase);
              const units = purchase.items.reduce((sum, item) => sum + item.quantity, 0);
              const isBusy = busyId === purchase.id;
              return (
                <article className="adminPurchaseCard" key={purchase.id}>
                  <div className="adminPurchaseCardHead">
                    <span className="adminPurchaseIcon"><Truck size={19} /></span>
                    <div className="adminPurchaseTitle">
                      <h3>{purchase.supplier}</h3>
                      <p>
                        <b>{purchase.number}</b>
                        <span><CalendarDays size={12} /> {formatPurchaseDate(purchase.purchasedAt)}</span>
                        {purchase.invoiceNumber && <span>Factura / remisión: {purchase.invoiceNumber}</span>}
                      </p>
                    </div>
                    <span className={`adminPurchaseBadge ${state.className}`}>{state.label}</span>
                    <strong className="adminPurchaseTotal">{formatPrice(purchase.total)}</strong>
                  </div>
                  <div className="adminPurchaseSummaryLine">
                    <span>{purchase.items.length} referencia(s) · {formatQuantity(units)} unidad(es)</span>
                    <span>Registrada {formatDateTime(purchase.createdAt)}</span>
                    {purchase.confirmedAt && <span>Confirmada {formatDateTime(purchase.confirmedAt)}</span>}
                    {purchase.revertedAt && purchase.status === "draft" && <span>Revertida {formatDateTime(purchase.revertedAt)}</span>}
                  </div>
                  <div className="adminPurchaseItemsPreview">
                    {purchase.items.slice(0, 3).map((item) => (
                      <span key={`${item.productId}-${item.optionId}`}>
                        {item.productName} · {item.optionLabel} <b>{formatQuantity(item.quantity)} u × {formatPrice(item.unitCost)}</b>
                      </span>
                    ))}
                    {purchase.items.length > 3 && <small>+{purchase.items.length - 3} referencia(s) más</small>}
                  </div>
                  {purchase.notes && <p className="adminPurchaseNote">“{purchase.notes}”</p>}
                  <footer className="adminPurchaseActions">
                    <button
                      type="button"
                      className="adminOutlineBtn"
                      onClick={() => setDetailId(purchase.id)}
                      aria-label={`Ver detalle de compra ${purchase.number}`}
                    >
                      Ver detalle
                    </button>
                    {purchase.status === "draft" && (
                      <button
                        type="button"
                        className="adminOutlineBtn"
                        onClick={() => openEditPurchase(purchase)}
                        aria-label={`Editar compra ${purchase.number}`}
                      >
                        <Pencil size={14} /> Editar
                      </button>
                    )}
                    {purchase.status === "draft" && (
                      <button
                        type="button"
                        className="adminPrimaryBtn"
                        onClick={() => changeStatus(purchase, "confirm")}
                        disabled={isBusy}
                        aria-label={`Confirmar compra ${purchase.number}`}
                      >
                        {isBusy ? <Loader2 size={15} className="isSpinning" /> : <CheckCircle2 size={15} />} Confirmar compra
                      </button>
                    )}
                    {purchase.status === "confirmed" && (
                      <button
                        type="button"
                        className="adminOutlineBtn"
                        onClick={() => changeStatus(purchase, "revert")}
                        disabled={isBusy}
                        aria-label={`Revertir compra ${purchase.number}`}
                      >
                        {isBusy ? <Loader2 size={15} className="isSpinning" /> : <RefreshCw size={14} />} Revertir compra
                      </button>
                    )}
                    {purchase.status === "draft" && (
                      <button
                        type="button"
                        className="adminIconBtn isDanger adminPurchaseDelete"
                        onClick={() => removePurchase(purchase)}
                        disabled={isBusy}
                        aria-label={`Eliminar compra ${purchase.number}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </footer>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {detailPurchase && (() => {
        const state = statusOf(detailPurchase);
        const isBusy = busyId === detailPurchase.id;
        return (
          <div className="adminModalOverlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setDetailId(null); }}>
            <section className="adminModal adminPurchaseDetailModal" role="dialog" aria-modal="true" aria-labelledby="purchase-detail-title">
              <header className="adminModalHead">
                <div>
                  <span>COMPRA · {detailPurchase.number}</span>
                  <h2 id="purchase-detail-title">{detailPurchase.supplier}</h2>
                </div>
                <button type="button" className="adminIconBtn" onClick={() => setDetailId(null)} aria-label="Cerrar detalle de compra">
                  <X size={20} />
                </button>
              </header>
              <div className="adminModalBody">
                <div className="adminPurchaseDetailTop">
                  <div><small>Estado</small><span className={`adminPurchaseBadge ${state.className}`}>{state.label}</span></div>
                  <div><small>Fecha de compra</small><b>{formatPurchaseDate(detailPurchase.purchasedAt)}</b></div>
                  <div><small>Factura / remisión</small><b>{detailPurchase.invoiceNumber || "Sin número"}</b></div>
                  <div><small>Total compra</small><strong>{formatPrice(detailPurchase.total)}</strong></div>
                </div>
                {detailPurchase.notes && <p className="adminPurchaseDetailNote">{detailPurchase.notes}</p>}
                <h3 className="adminDetailTitle"><ClipboardList size={15} /> Productos comprados</h3>
                <div className="adminPurchaseDetailItems">
                  <div className="isHeader"><span>Producto / presentación</span><span>Cantidad</span><span>Costo unitario</span><span>Subtotal</span></div>
                  {detailPurchase.items.map(renderItemRow)}
                </div>
                <div className="adminPurchaseDetailMeta">
                  <span>Registrada: {formatDateTime(detailPurchase.createdAt)}</span>
                  {detailPurchase.confirmedAt && <span>Confirmada: {formatDateTime(detailPurchase.confirmedAt)}</span>}
                  {detailPurchase.revertedAt && detailPurchase.status === "draft" && <span>Revertida: {formatDateTime(detailPurchase.revertedAt)}</span>}
                </div>
                {detailPurchase.status === "confirmed" && (
                  <p className="adminHintText">Esta compra ya sumó stock y actualizó los costos. Para corregirla, revierte primero la compra.</p>
                )}
                {detailPurchase.status === "draft" && detailPurchase.revertedAt && (
                  <p className="adminHintText">La compra fue revertida: el stock y el costo anterior quedaron restaurados. Puedes editarla y confirmarla nuevamente.</p>
                )}
              </div>
              <footer className="adminModalFoot adminPurchaseDetailFoot">
                {detailPurchase.status === "draft" && (
                  <button type="button" className="adminOutlineBtn" onClick={() => { setDetailId(null); openEditPurchase(detailPurchase); }}>
                    <Pencil size={14} /> Editar borrador
                  </button>
                )}
                <span className="adminModalFootSpacer" />
                {detailPurchase.status === "draft" && (
                  <button
                    type="button"
                    className="adminPrimaryBtn"
                    onClick={() => changeStatus(detailPurchase, "confirm")}
                    disabled={isBusy}
                  >
                    {isBusy ? <Loader2 size={15} className="isSpinning" /> : <CheckCircle2 size={15} />} Confirmar compra
                  </button>
                )}
                {detailPurchase.status === "confirmed" && (
                  <button
                    type="button"
                    className="adminOutlineBtn"
                    onClick={() => changeStatus(detailPurchase, "revert")}
                    disabled={isBusy}
                  >
                    {isBusy ? <Loader2 size={15} className="isSpinning" /> : <RefreshCw size={14} />} Revertir compra
                  </button>
                )}
              </footer>
            </section>
          </div>
        );
      })()}

      {draft && (
        <div className="adminModalOverlay" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setDraft(null); }}>
          <form className="adminModal adminPurchaseEditorModal" onSubmit={savePurchase}>
            <header className="adminModalHead">
              <div>
                <span>{editingId ? "EDITAR COMPRA" : "NUEVA COMPRA"}</span>
                <h2>{editingId ? "Editar borrador" : "Registrar una compra"}</h2>
              </div>
              <button type="button" className="adminIconBtn" onClick={() => setDraft(null)} disabled={saving} aria-label="Cerrar formulario de compra">
                <X size={20} />
              </button>
            </header>
            <div className="adminModalBody">
              <section className="adminFormSection">
                <h3>Datos de la compra</h3>
                <div className="adminFormGrid">
                  <label className="adminField">
                    Proveedor <i>*</i>
                    <input value={draft.supplier} onChange={(event) => setDraft({ ...draft, supplier: event.target.value })} placeholder="Nombre del proveedor" required />
                  </label>
                  <label className="adminField">
                    Factura o remisión <small>Opcional</small>
                    <input value={draft.invoiceNumber} onChange={(event) => setDraft({ ...draft, invoiceNumber: event.target.value })} placeholder="Ej. FE-2048" />
                  </label>
                  <label className="adminField">
                    Fecha de compra <i>*</i>
                    <input type="date" value={draft.purchasedAt} onChange={(event) => setDraft({ ...draft, purchasedAt: event.target.value })} required />
                  </label>
                  <label className="adminField adminFieldFull">
                    Notas <small>Opcional</small>
                    <textarea value={draft.notes} onChange={(event) => setDraft({ ...draft, notes: event.target.value })} rows={2} maxLength={700} placeholder="Observaciones de la compra, forma de pago o entrega..." />
                  </label>
                </div>
              </section>

              <section className="adminFormSection">
                <div className="adminFormSectionHead">
                  <div>
                    <h3>Productos comprados</h3>
                    <p>Indica la cantidad y el costo unitario real de cada presentación.</p>
                  </div>
                  <button type="button" className="adminOutlineBtn" onClick={addLine}>
                    <Plus size={15} /> Añadir producto
                  </button>
                </div>
                <div className="adminPurchaseLines">
                  {draft.lines.map((line, index) => {
                    const product = products.find((item) => item.id === line.productId);
                    const option = product?.options.find((item) => item.id === line.optionId);
                    const lineSubtotal = (Number(line.quantity) || 0) * (Number(line.unitCost) || 0);
                    return (
                      <div className="adminPurchaseLine" key={line.lineKey}>
                        <label className="adminField">
                          Producto {index + 1}
                          <select value={line.productId} onChange={(event) => changeProduct(line.lineKey, event.target.value)}>
                            {!product && <option value={line.productId}>Producto no disponible</option>}
                            {products.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                          </select>
                        </label>
                        <label className="adminField">
                          Presentación
                          <select value={line.optionId} onChange={(event) => changeOption(line.lineKey, event.target.value)}>
                            {!option && <option value={line.optionId}>Presentación no disponible</option>}
                            {product?.options.map((item) => <option key={item.id} value={item.id}>{item.label} · stock {item.stock}</option>)}
                          </select>
                        </label>
                        <label className="adminField">
                          Cantidad
                          <input type="number" min={1} step={1} value={line.quantity} onChange={(event) => updateLine(line.lineKey, { quantity: event.target.value })} required />
                        </label>
                        <label className="adminField">
                          Costo unitario COP
                          <input type="number" min={0} step={100} value={line.unitCost} onChange={(event) => updateLine(line.lineKey, { unitCost: event.target.value })} placeholder="Costo por unidad" required />
                        </label>
                        <div className="adminPurchaseLineSubtotal">
                          <small>SUBTOTAL</small>
                          <b>{formatPrice(lineSubtotal)}</b>
                        </div>
                        <button
                          type="button"
                          className="adminIconBtn isDanger"
                          onClick={() => removeLine(line.lineKey)}
                          disabled={draft.lines.length <= 1}
                          aria-label={`Eliminar línea ${index + 1}`}
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    );
                  })}
                </div>
                <div className="adminPurchaseEditorTotal">
                  <span>Total de la compra</span>
                  <strong>{formatPrice(draftTotal)}</strong>
                </div>
                <p className="adminHintText">La compra se guarda como borrador. El stock y los costos solo cambian cuando la confirmas.</p>
              </section>

              {formError && <p className="adminFormError" role="alert">{formError}</p>}
            </div>
            <footer className="adminModalFoot">
              <button type="button" className="adminOutlineBtn" onClick={() => setDraft(null)} disabled={saving}>Cancelar</button>
              <button type="submit" className="adminPrimaryBtn" disabled={saving}>
                {saving ? <Loader2 size={15} className="isSpinning" /> : <CheckCircle2 size={15} />}
                {saving ? "Guardando..." : "Guardar borrador"}
              </button>
            </footer>
          </form>
        </div>
      )}
    </section>
  );
}
