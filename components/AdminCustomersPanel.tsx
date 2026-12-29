"use client";

import {
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  MessageCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { formatPrice } from "@/lib/catalog";
import type {
  Customer,
  OrderRecord,
  PaymentAccount,
  PaymentMethod,
  PaymentRecord,
} from "@/lib/store";

type CustomersPanelProps = {
  customers: Customer[];
  orders: OrderRecord[];
  payments: PaymentRecord[];
  accounts: PaymentAccount[];
  onRefresh: () => Promise<void>;
  notify: (kind: "success" | "error", text: string) => void;
};

type CustomerDraft = {
  name: string;
  phone: string;
  document: string;
  country: string;
  city: string;
  address: string;
  notes: string;
};

type CustomerSummary = Customer & {
  ordersCount: number;
  confirmedCount: number;
  pendingCount: number;
  cancelledCount: number;
  totalBought: number;
  totalPaid: number;
  balance: number;
  averageTicket: number;
  lastPurchaseAt: string | null;
};

const METHODS: PaymentMethod[] = ["efectivo", "nequi", "transferencia", "tarjeta", "otro"];
const METHOD_LABELS: Record<PaymentMethod, string> = {
  efectivo: "Efectivo",
  nequi: "Nequi",
  transferencia: "Transferencia",
  tarjeta: "Tarjeta",
  otro: "Otro",
};
const STATUS_LABELS: Record<OrderRecord["status"], string> = {
  pending: "Pendiente",
  confirmed: "Confirmado",
  delivered: "Entregado",
  cancelled: "Cancelado",
};
const EMPTY_DRAFT: CustomerDraft = {
  name: "",
  phone: "",
  document: "",
  country: "",
  city: "",
  address: "",
  notes: "",
};

function balanceOf(order: OrderRecord): number {
  return Math.max(0, order.total - (order.paidTotal || 0));
}

function formatDay(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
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

function paymentLabel(order: OrderRecord): { label: string; className: string } {
  const paid = order.paidTotal || 0;
  const balance = balanceOf(order);
  if (order.total > 0 && balance <= 0) return { label: "Pagado", className: "paid" };
  if (paid > 0) return { label: `Abonado ${formatPrice(paid)}`, className: "partial" };
  return { label: "Sin pagar", className: "unpaid" };
}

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

export default function AdminCustomersPanel({
  customers,
  orders,
  payments,
  accounts,
  onRefresh,
  notify,
}: CustomersPanelProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "debtors" | "clear">("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [customerDraft, setCustomerDraft] = useState<CustomerDraft | null>(null);
  const [editingCustomerId, setEditingCustomerId] = useState<string | null>(null);
  const [customerError, setCustomerError] = useState<string | null>(null);
  const [savingCustomer, setSavingCustomer] = useState(false);
  const [paymentOrderCode, setPaymentOrderCode] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState<PaymentMethod>("efectivo");
  const [payAccountId, setPayAccountId] = useState("");
  const [payNote, setPayNote] = useState("");
  const [payError, setPayError] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [busyPaymentId, setBusyPaymentId] = useState<string | null>(null);

  const summaries = useMemo<CustomerSummary[]>(() => {
    return customers.map((customer) => {
      const customerOrders = orders.filter((order) => order.customerId === customer.id);
      const salesOrders = customerOrders.filter((order) => order.status === "confirmed" || order.status === "delivered");
      const codes = new Set(customerOrders.map((order) => order.code));
      const totalBought = salesOrders.reduce((sum, order) => sum + order.total, 0);
      const totalPaid = payments.filter((payment) => codes.has(payment.orderCode)).reduce((sum, payment) => sum + payment.amount, 0);
      const balance = salesOrders.reduce((sum, order) => sum + balanceOf(order), 0);
      const lastPurchaseAt = salesOrders
        .map((order) => order.confirmedAt || order.createdAt)
        .sort()
        .reverse()[0] ?? null;
      return {
        ...customer,
        ordersCount: customerOrders.length,
        confirmedCount: salesOrders.length,
        pendingCount: customerOrders.filter((order) => order.status === "pending").length,
        cancelledCount: customerOrders.filter((order) => order.status === "cancelled").length,
        totalBought,
        totalPaid,
        balance,
        averageTicket: salesOrders.length ? Math.round(totalBought / salesOrders.length) : 0,
        lastPurchaseAt,
      };
    });
  }, [customers, orders, payments]);

  const stats = useMemo(() => {
    const debtors = summaries.filter((customer) => customer.balance > 0);
    return {
      customers: summaries.length,
      debtors: debtors.length,
      receivable: summaries.reduce((sum, customer) => sum + customer.balance, 0),
      collected: payments.reduce((sum, payment) => sum + payment.amount, 0),
    };
  }, [payments, summaries]);

  const filtered = useMemo(() => {
    const needle = query
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    return summaries
      .filter((customer) => {
        if (filter === "debtors" && customer.balance <= 0) return false;
        if (filter === "clear" && customer.balance > 0) return false;
        if (!needle) return true;
        const haystack = `${customer.name} ${customer.phone} ${customer.document} ${customer.city}`
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "");
        return haystack.includes(needle);
      })
      .sort((a, b) => b.balance - a.balance || a.name.localeCompare(b.name, "es"));
  }, [filter, query, summaries]);

  const selected = selectedId ? summaries.find((customer) => customer.id === selectedId) ?? null : null;
  const selectedOrders = selected
    ? orders
        .filter((order) => order.customerId === selected.id)
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    : [];
  const selectedPayments = selected
    ? payments
        .filter((payment) => selectedOrders.some((order) => order.code === payment.orderCode))
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
    : [];
  const selectedDebtOrders = selectedOrders.filter(
    (order) => (order.status === "confirmed" || order.status === "delivered") && balanceOf(order) > 0,
  );
  const selectedTopProducts = useMemo(() => {
    const groups = new Map<string, { name: string; qty: number; total: number }>();
    for (const order of selectedOrders) {
      if (order.status !== "confirmed" && order.status !== "delivered") continue;
      for (const item of order.items) {
        const key = item.productId || item.productName;
        const row = groups.get(key) ?? { name: item.productName, qty: 0, total: 0 };
        row.qty += item.quantity;
        row.total += item.lineTotal;
        groups.set(key, row);
      }
    }
    return Array.from(groups.values()).sort((a, b) => b.total - a.total);
  }, [selectedOrders]);

  const paymentOrder = paymentOrderCode ? orders.find((order) => order.code === paymentOrderCode) ?? null : null;
  const paymentAccountsForMethod = accounts.filter((account) => account.active && account.method === payMethod);

  const openNewCustomer = () => {
    setEditingCustomerId(null);
    setCustomerDraft({ ...EMPTY_DRAFT });
    setCustomerError(null);
  };

  const openEditCustomer = (customer: Customer) => {
    setEditingCustomerId(customer.id);
    setCustomerDraft({
      name: customer.name,
      phone: customer.phone,
      document: customer.document,
      country: customer.country,
      city: customer.city,
      address: customer.address,
      notes: customer.notes,
    });
    setCustomerError(null);
  };

  const saveCustomer = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!customerDraft || savingCustomer) return;
    setSavingCustomer(true);
    setCustomerError(null);
    try {
      if (editingCustomerId) {
        await requestJson(`/api/admin/customers/${editingCustomerId}`, {
          method: "PUT",
          body: JSON.stringify(customerDraft),
        });
      } else {
        await requestJson("/api/admin/customers", { method: "POST", body: JSON.stringify(customerDraft) });
      }
      await onRefresh();
      notify("success", editingCustomerId ? "Cliente actualizado." : "Cliente creado.");
      setCustomerDraft(null);
      setEditingCustomerId(null);
    } catch (error) {
      setCustomerError(error instanceof Error ? error.message : "No pudimos guardar el cliente.");
    } finally {
      setSavingCustomer(false);
    }
  };

  const deleteCustomer = async (customer: CustomerSummary) => {
    if (!window.confirm(`¿Eliminar a ${customer.name}? Solo es posible si no tiene pedidos registrados.`)) return;
    try {
      await requestJson(`/api/admin/customers/${customer.id}`, { method: "DELETE" });
      await onRefresh();
      setSelectedId(null);
      notify("success", "Cliente eliminado.");
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "No pudimos eliminar el cliente.");
    }
  };

  const openPayment = (order: OrderRecord) => {
    setPaymentOrderCode(order.code);
    setPayAmount(String(balanceOf(order)));
    setPayMethod("efectivo");
    setPayAccountId(accounts.find((account) => account.active && account.method === "efectivo")?.id ?? "");
    setPayNote("");
    setPayError(null);
  };

  const savePayment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!paymentOrder || paying) return;
    setPaying(true);
    setPayError(null);
    try {
      await requestJson(`/api/admin/orders/${paymentOrder.code}/payments`, {
        method: "POST",
        body: JSON.stringify({
          amount: Number(payAmount),
          method: payMethod,
          accountId: payAccountId || undefined,
          note: payNote,
        }),
      });
      await onRefresh();
      notify("success", `Abono registrado para ${paymentOrder.code}.`);
      setPaymentOrderCode(null);
    } catch (error) {
      setPayError(error instanceof Error ? error.message : "No pudimos registrar el abono.");
    } finally {
      setPaying(false);
    }
  };

  const removePayment = async (payment: PaymentRecord) => {
    if (!window.confirm(`¿Eliminar el abono de ${formatPrice(payment.amount)} del pedido ${payment.orderCode}? El saldo aumentará.`)) {
      return;
    }
    setBusyPaymentId(payment.id);
    try {
      await requestJson(`/api/admin/payments/${payment.id}`, { method: "DELETE" });
      await onRefresh();
      notify("success", "Abono eliminado y saldo actualizado.");
    } catch (error) {
      notify("error", error instanceof Error ? error.message : "No pudimos eliminar el abono.");
    } finally {
      setBusyPaymentId(null);
    }
  };

  return (
    <section className="adminTabPanel" aria-label="Clientes y cartera">
      <div className="adminSectionHead">
        <div>
          <h2>Clientes y cartera</h2>
          <p>Consulta quién debe, registra abonos y revisa el historial completo de cada cliente.</p>
        </div>
        <button type="button" className="adminPrimaryBtn" onClick={openNewCustomer}>
          <Plus size={16} /> Nuevo cliente
        </button>
      </div>

      <div className="adminStatsGrid">
        <article className="adminStatCard">
          <div className="adminStatTop">
            <span>Clientes registrados</span>
            <div className="adminStatIcon blue"><Users size={18} /></div>
          </div>
          <strong>{stats.customers}</strong>
          <p>con historial y datos de contacto</p>
        </article>
        <article className="adminStatCard">
          <div className="adminStatTop">
            <span>Clientes con saldo</span>
            <div className="adminStatIcon rose"><Clock size={18} /></div>
          </div>
          <strong>{stats.debtors}</strong>
          <p>tienen cuentas por cobrar</p>
        </article>
        <article className="adminStatCard">
          <div className="adminStatTop">
            <span>Total por cobrar</span>
            <div className="adminStatIcon gold"><Wallet size={18} /></div>
          </div>
          <strong>{formatPrice(stats.receivable)}</strong>
          <p>saldo pendiente de pedidos confirmados</p>
        </article>
        <article className="adminStatCard">
          <div className="adminStatTop">
            <span>Total abonado</span>
            <div className="adminStatIcon green"><CheckCircle2 size={18} /></div>
          </div>
          <strong>{formatPrice(stats.collected)}</strong>
          <p>pagos y abonos registrados</p>
        </article>
      </div>

      <div className="adminPanel adminCustomerPanel">
        <div className="adminCustomerToolbar">
          <label className="adminSearch">
            <Search size={17} />
            <span className="srOnly">Buscar cliente</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por nombre, teléfono, documento o ciudad..."
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label="Limpiar búsqueda">
                <X size={14} />
              </button>
            )}
          </label>
          <div className="adminFilterTabs" role="group" aria-label="Filtrar clientes por cartera">
            {([
              ["all", `Todos ${summaries.length}`],
              ["debtors", `Con saldo ${stats.debtors}`],
              ["clear", `Al día ${summaries.length - stats.debtors}`],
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
            <Users size={27} />
            <p>{summaries.length === 0 ? "Aún no hay clientes. Se crean automáticamente con cada pedido o puedes agregarlos aquí." : "No hay clientes con esa búsqueda o filtro."}</p>
          </div>
        ) : (
          <div className="adminCustomerList">
            {filtered.map((customer) => (
              <article className="adminCustomerRow" key={customer.id}>
                <div className="adminCustomerAvatar" aria-hidden="true">{customer.name.trim().charAt(0).toUpperCase()}</div>
                <div className="adminCustomerMain">
                  <h3>{customer.name}</h3>
                  <p>
                    {customer.phone && <span><MessageCircle size={12} /> {customer.phone}</span>}
                    {customer.document && (
                      <span>{customer.documentType === "nit" ? "NIT" : customer.documentType === "cedula" ? "Cédula" : "Doc."} {customer.document}</span>
                    )}
                    {customer.city && <span>{customer.city}</span>}
                  </p>
                </div>
                <div className="adminCustomerMetric">
                  <small>PEDIDOS</small>
                  <b>{customer.confirmedCount} confirmados</b>
                </div>
                <div className="adminCustomerMetric">
                  <small>COMPRADO</small>
                  <b>{formatPrice(customer.totalBought)}</b>
                </div>
                <div className="adminCustomerMetric">
                  <small>SALDO</small>
                  <b className={customer.balance > 0 ? "isDebt" : "isClear"}>{formatPrice(customer.balance)}</b>
                </div>
                <div className="adminCustomerActions">
                  <button type="button" className="adminOutlineBtn" onClick={() => setSelectedId(customer.id)}>
                    Ver cuenta
                  </button>
                  <button type="button" className="adminIconBtn" onClick={() => openEditCustomer(customer)} aria-label={`Editar ${customer.name}`}>
                    <Pencil size={15} />
                  </button>
                  {customer.ordersCount === 0 && (
                    <button type="button" className="adminIconBtn isDanger" onClick={() => deleteCustomer(customer)} aria-label={`Eliminar ${customer.name}`}>
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {customerDraft && (
        <div className="adminModalOverlay" onMouseDown={(event) => { if (event.target === event.currentTarget && !savingCustomer) setCustomerDraft(null); }}>
          <form className="adminModal adminCustomerFormModal" onSubmit={saveCustomer}>
            <header className="adminModalHead">
              <div>
                <span>CLIENTES</span>
                <h2>{editingCustomerId ? "Editar cliente" : "Nuevo cliente"}</h2>
              </div>
              <button type="button" className="adminIconBtn" onClick={() => setCustomerDraft(null)} disabled={savingCustomer} aria-label="Cerrar formulario de cliente">
                <X size={20} />
              </button>
            </header>
            <div className="adminModalBody">
              <div className="adminFormGrid">
                <label className="adminField">
                  Nombre completo <i>*</i>
                  <input value={customerDraft.name} onChange={(event) => setCustomerDraft({ ...customerDraft, name: event.target.value })} required />
                </label>
                <label className="adminField">
                  WhatsApp o teléfono <i>*</i>
                  <input value={customerDraft.phone} onChange={(event) => setCustomerDraft({ ...customerDraft, phone: event.target.value })} inputMode="tel" placeholder="Ej. 300 123 4567" required />
                </label>
                <label className="adminField">
                  Documento / NIT
                  <input value={customerDraft.document} onChange={(event) => setCustomerDraft({ ...customerDraft, document: event.target.value })} />
                </label>
                <label className="adminField">
                  País
                  <input value={customerDraft.country} onChange={(event) => setCustomerDraft({ ...customerDraft, country: event.target.value })} placeholder="Colombia" />
                </label>
                <label className="adminField">
                  Ciudad
                  <input value={customerDraft.city} onChange={(event) => setCustomerDraft({ ...customerDraft, city: event.target.value })} />
                </label>
                <label className="adminField">
                  Dirección
                  <input value={customerDraft.address} onChange={(event) => setCustomerDraft({ ...customerDraft, address: event.target.value })} />
                </label>
                <label className="adminField adminFieldFull">
                  Notas
                  <textarea value={customerDraft.notes} onChange={(event) => setCustomerDraft({ ...customerDraft, notes: event.target.value })} rows={3} placeholder="Preferencias, referencias, datos adicionales..." />
                </label>
              </div>
              {customerError && <p className="adminFormError" role="alert">{customerError}</p>}
            </div>
            <footer className="adminModalFoot">
              <button type="button" className="adminOutlineBtn" onClick={() => setCustomerDraft(null)} disabled={savingCustomer}>Cancelar</button>
              <button type="submit" className="adminPrimaryBtn" disabled={savingCustomer}>
                {savingCustomer ? <Loader2 size={15} className="isSpinning" /> : <CheckCircle2 size={15} />}
                {savingCustomer ? "Guardando..." : "Guardar cliente"}
              </button>
            </footer>
          </form>
        </div>
      )}

      {selected && (
        <div className="adminModalOverlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedId(null); }}>
          <section className="adminModal adminCustomerDetailModal" role="dialog" aria-modal="true" aria-labelledby="customer-detail-title">
            <header className="adminModalHead">
              <div>
                <span>ESTADO DE CUENTA</span>
                <h2 id="customer-detail-title">{selected.name}</h2>
              </div>
              <button type="button" className="adminIconBtn" onClick={() => setSelectedId(null)} aria-label="Cerrar estado de cuenta">
                <X size={20} />
              </button>
            </header>
            <div className="adminModalBody adminCustomerDetailBody">
              <div className="adminCustomerContactCard">
                <div className="adminCustomerAvatar large" aria-hidden="true">{selected.name.trim().charAt(0).toUpperCase()}</div>
                <div>
                  <p><MessageCircle size={13} /> {selected.phone || "Sin teléfono"}</p>
                  {selected.document && (
                    <p>{selected.documentType === "nit" ? "NIT" : selected.documentType === "cedula" ? "Cédula" : "Documento"}: {selected.document}</p>
                  )}
                  <p>{[selected.city, selected.country].filter(Boolean).join(", ") || "Sin ubicación"}</p>
                  {selected.address && <p>{selected.address}</p>}
                  {selected.notes && <p className="adminCustomerNotes">“{selected.notes}”</p>}
                </div>
                <button type="button" className="adminOutlineBtn" onClick={() => openEditCustomer(selected)}>
                  <Pencil size={14} /> Editar cliente
                </button>
              </div>

              <div className="adminCustomerStats">
                <div><small>Total comprado</small><b>{formatPrice(selected.totalBought)}</b></div>
                <div><small>Total abonado</small><b>{formatPrice(selected.totalPaid)}</b></div>
                <div className={selected.balance > 0 ? "isDebt" : ""}><small>Saldo pendiente</small><b>{formatPrice(selected.balance)}</b></div>
                <div><small>Ticket promedio</small><b>{formatPrice(selected.averageTicket)}</b></div>
                <div><small>Pedidos confirmados</small><b>{selected.confirmedCount}</b><em>{selected.pendingCount} pendientes · {selected.cancelledCount} cancelados</em></div>
                <div><small>Última compra</small><b>{formatDay(selected.lastPurchaseAt)}</b></div>
              </div>

              <h3 className="adminDetailTitle"><Wallet size={15} /> Cuentas por cobrar</h3>
              {selectedDebtOrders.length === 0 ? (
                <p className="adminHintText">Sin saldos pendientes. Este cliente está al día.</p>
              ) : (
                <div className="adminDebtList">
                  {selectedDebtOrders.map((order) => (
                    <div key={order.code}>
                      <span><b>{order.code}</b><small>{formatDay(order.confirmedAt || order.createdAt)} · Total {formatPrice(order.total)} · Abonado {formatPrice(order.paidTotal || 0)}</small></span>
                      <strong>{formatPrice(balanceOf(order))}</strong>
                      <button type="button" className="adminPrimaryBtn" onClick={() => openPayment(order)}>
                        <Plus size={14} /> Registrar abono
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <h3 className="adminDetailTitle"><CreditCard size={15} /> Medios de pago</h3>
              {selectedPayments.length === 0 ? (
                <p className="adminHintText">Aún no hay abonos registrados para este cliente.</p>
              ) : (
                <div className="adminPaymentMethods">
                  {METHODS.map((method) => {
                    const rows = selectedPayments.filter((payment) => payment.method === method);
                    if (!rows.length) return null;
                    const total = rows.reduce((sum, payment) => sum + payment.amount, 0);
                    const pct = selected.totalPaid > 0 ? Math.round((total / selected.totalPaid) * 100) : 0;
                    return (
                      <div key={method}>
                        <span>{METHOD_LABELS[method]}</span>
                        <i><b style={{ width: `${Math.max(3, pct)}%` }} /></i>
                        <small>{rows.length}</small>
                        <strong>{formatPrice(total)}</strong>
                        <em>{pct}%</em>
                      </div>
                    );
                  })}
                </div>
              )}

              {selectedTopProducts.length > 0 && (
                <>
                  <h3 className="adminDetailTitle"><Users size={15} /> Productos más comprados</h3>
                  <div className="adminTopList">
                    {selectedTopProducts.map((product) => (
                      <div key={product.name}>
                        <span>{product.name}</span>
                        <small>{product.qty} u</small>
                        <b>{formatPrice(product.total)}</b>
                      </div>
                    ))}
                  </div>
                </>
              )}

              <h3 className="adminDetailTitle"><Clock size={15} /> Pedidos ({selectedOrders.length})</h3>
              {selectedOrders.length === 0 ? (
                <p className="adminHintText">Este cliente aún no tiene pedidos.</p>
              ) : (
                <div className="adminHistoryOrders">
                  {selectedOrders.map((order) => {
                    const pay = paymentLabel(order);
                    return (
                      <div key={order.code}>
                        <div>
                          <b>{order.code}</b>
                          <span className={`adminStatus status-${order.status}`}>{STATUS_LABELS[order.status]}</span>
                          <small>{formatDay(order.createdAt)}</small>
                          <strong>{formatPrice(order.total)}</strong>
                        </div>
                        <p>{order.items.map((item) => `${item.quantity} × ${item.productName} (${item.optionLabel})`).join(" · ")}</p>
                        <div className="adminHistoryOrderPay">
                          <span className={`adminPayTag ${pay.className}`}>{pay.label}</span>
                          <small>Saldo: {formatPrice(balanceOf(order))}</small>
                          {(order.status === "confirmed" || order.status === "delivered") && balanceOf(order) > 0 && (
                            <button type="button" className="adminTextBtn" onClick={() => openPayment(order)}>
                              <Plus size={13} /> Abonar
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <h3 className="adminDetailTitle"><Wallet size={15} /> Historial de abonos ({selectedPayments.length})</h3>
              {selectedPayments.length === 0 ? (
                <p className="adminHintText">Sin pagos registrados.</p>
              ) : (
                <div className="adminPaymentHistory">
                  {selectedPayments.map((payment) => (
                    <div key={payment.id}>
                      <span>
                        <b>{payment.orderCode}</b>
                        <small>{formatDateTime(payment.createdAt)} · {METHOD_LABELS[payment.method]}{payment.accountName ? ` · ${payment.accountName}` : ""}{payment.note ? ` · ${payment.note}` : ""}</small>
                      </span>
                      <strong>{formatPrice(payment.amount)}</strong>
                      <button
                        type="button"
                        className="adminIconBtn isDanger"
                        onClick={() => removePayment(payment)}
                        disabled={busyPaymentId === payment.id}
                        aria-label={`Eliminar abono de ${payment.orderCode}`}
                      >
                        {busyPaymentId === payment.id ? <Loader2 size={14} className="isSpinning" /> : <Trash2 size={14} />}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {paymentOrder && (
        <div className="adminModalOverlay" onMouseDown={(event) => { if (event.target === event.currentTarget && !paying) setPaymentOrderCode(null); }}>
          <form className="adminModal adminPaymentModal" onSubmit={savePayment}>
            <header className="adminModalHead">
              <div>
                <span>COBRO · {paymentOrder.code}</span>
                <h2>Registrar abono</h2>
              </div>
              <button type="button" className="adminIconBtn" onClick={() => setPaymentOrderCode(null)} disabled={paying} aria-label="Cerrar formulario de abono">
                <X size={20} />
              </button>
            </header>
            <div className="adminModalBody">
              <div className="adminPaymentSummary">
                <span>Total del pedido <b>{formatPrice(paymentOrder.total)}</b></span>
                <span>Abonado <b>{formatPrice(paymentOrder.paidTotal || 0)}</b></span>
                <span>Saldo pendiente <strong>{formatPrice(balanceOf(paymentOrder))}</strong></span>
              </div>
              <div className="adminFormGrid">
                <label className="adminField">
                  Monto del abono <i>*</i>
                  <input type="number" min={1} max={balanceOf(paymentOrder)} step={1} value={payAmount} onChange={(event) => setPayAmount(event.target.value)} required />
                </label>
                <label className="adminField">
                  Método de pago <i>*</i>
                  <select
                    value={payMethod}
                    onChange={(event) => {
                      const method = event.target.value as PaymentMethod;
                      setPayMethod(method);
                      setPayAccountId(accounts.find((account) => account.active && account.method === method)?.id ?? "");
                    }}
                  >
                    {METHODS.map((method) => <option key={method} value={method}>{METHOD_LABELS[method]}</option>)}
                  </select>
                </label>
                <label className="adminField adminFieldFull">
                  ¿A qué cuenta entró?
                  <select value={payAccountId} onChange={(event) => setPayAccountId(event.target.value)}>
                    <option value="">Sin especificar</option>
                    {paymentAccountsForMethod.map((account) => (
                      <option key={account.id} value={account.id}>{account.name}{account.detail ? ` · ${account.detail}` : ""}</option>
                    ))}
                  </select>
                  {paymentAccountsForMethod.length === 0 && <small>No hay cuentas configuradas para {METHOD_LABELS[payMethod].toLowerCase()}. Puedes agregarlas en Ajustes → Cuentas de cobro.</small>}
                </label>
                <label className="adminField adminFieldFull">
                  Nota del abono <small>Opcional</small>
                  <input value={payNote} onChange={(event) => setPayNote(event.target.value)} placeholder="Ej. abono parcial en efectivo" maxLength={240} />
                </label>
              </div>
              <button type="button" className="adminTextBtn" onClick={() => setPayAmount(String(balanceOf(paymentOrder)))}>
                Usar el saldo completo ({formatPrice(balanceOf(paymentOrder))})
              </button>
              {payError && <p className="adminFormError" role="alert">{payError}</p>}
            </div>
            <footer className="adminModalFoot">
              <button type="button" className="adminOutlineBtn" onClick={() => setPaymentOrderCode(null)} disabled={paying}>Cancelar</button>
              <button type="submit" className="adminPrimaryBtn" disabled={paying}>
                {paying ? <Loader2 size={15} className="isSpinning" /> : <CheckCircle2 size={15} />}
                {paying ? "Registrando..." : "Guardar abono"}
              </button>
            </footer>
          </form>
        </div>
      )}
    </section>
  );
}
