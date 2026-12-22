"use client";

import {
  AlertTriangle,
  BarChart3,
  CalendarDays,
  Clock,
  CreditCard,
  FileText,
  Loader2,
  RefreshCw,
  TrendingUp,
  Truck,
  Users,
  Wallet,
} from "lucide-react";
import { useEffect, useState } from "react";
import { formatPrice } from "@/lib/catalog";
import type { PaymentMethod, ReportDetail } from "@/lib/store";

type ReportsPanelProps = {
  onOpenCustomers: () => void;
  onOpenProducts: () => void;
};

type PeriodKey = "today" | "7" | "30" | "90" | "month" | "custom";

const PERIOD_OPTIONS: Array<{ value: PeriodKey; label: string }> = [
  { value: "today", label: "Hoy" },
  { value: "7", label: "Últimos 7 días" },
  { value: "30", label: "Últimos 30 días" },
  { value: "90", label: "Últimos 90 días" },
  { value: "month", label: "Este mes" },
  { value: "custom", label: "Rango personalizado" },
];

const METHOD_LABELS: Record<PaymentMethod, string> = {
  efectivo: "Efectivo",
  nequi: "Nequi",
  transferencia: "Transferencia",
  tarjeta: "Tarjeta",
  otro: "Otro",
};

function bogotaDate(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function addDays(dateValue: string, days: number): string {
  const date = new Date(`${dateValue}T12:00:00.000-05:00`);
  date.setUTCDate(date.getUTCDate() + days);
  return bogotaDate(date);
}

function quickRange(period: Exclude<PeriodKey, "custom">): { from: string; to: string } {
  const today = bogotaDate();
  if (period === "today") return { from: today, to: today };
  if (period === "month") return { from: `${today.slice(0, 8)}01`, to: today };
  return { from: addDays(today, -(Number(period) - 1)), to: today };
}

function formatDay(value: string): string {
  const date = new Date(`${value}T12:00:00.000-05:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeZone: "America/Bogota" }).format(date);
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("es-CO", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Bogota",
  }).format(date);
}

export default function AdminReportsPanel({ onOpenCustomers, onOpenProducts }: ReportsPanelProps) {
  const initial = quickRange("month");
  const [period, setPeriod] = useState<PeriodKey>("month");
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [report, setReport] = useState<ReportDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedMethod, setExpandedMethod] = useState<PaymentMethod | null>(null);

  const loadReport = async (fromValue: string, toValue: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/reports?from=${encodeURIComponent(fromValue)}&to=${encodeURIComponent(toValue)}`, {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (response.status === 401) {
        window.location.href = "/admin/login";
        return;
      }
      const data = (await response.json().catch(() => null)) as { report?: ReportDetail; error?: string } | null;
      if (!response.ok || !data?.report) throw new Error(data?.error || "No pudimos cargar el informe.");
      setReport(data.report);
      setExpandedMethod(null);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "No pudimos cargar el informe.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (period === "custom") return;
    const range = quickRange(period);
    setFrom(range.from);
    setTo(range.to);
    void loadReport(range.from, range.to);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period]);

  const applyCustomRange = () => {
    if (!from || !to) {
      setError("Selecciona la fecha inicial y la fecha final.");
      return;
    }
    if (from > to) {
      setError("La fecha inicial no puede ser posterior a la fecha final.");
      return;
    }
    void loadReport(from, to);
  };

  return (
    <section className="adminTabPanel" aria-label="Informe de reportes">
      <div className="adminSectionHead">
        <div>
          <h2>Informe de reportes</h2>
          <p>Ventas, cobros, cartera y productos por período. Elige fechas rápidas o un rango personalizado.</p>
        </div>
      </div>

      <div className="adminReportControls">
        <label className="adminField">
          <span>Período</span>
          <select value={period} onChange={(event) => setPeriod(event.target.value as PeriodKey)}>
            {PERIOD_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        {period === "custom" ? (
          <>
            <label className="adminField">
              <span>Desde</span>
              <input type="date" value={from} max={to || undefined} onChange={(event) => setFrom(event.target.value)} />
            </label>
            <label className="adminField">
              <span>Hasta</span>
              <input type="date" value={to} min={from || undefined} onChange={(event) => setTo(event.target.value)} />
            </label>
            <button type="button" className="adminPrimaryBtn" onClick={applyCustomRange} disabled={loading}>
              {loading ? <Loader2 size={15} className="isSpinning" /> : <CalendarDays size={15} />} Aplicar rango
            </button>
          </>
        ) : (
          <div className="adminReportRangePreview">
            <CalendarDays size={15} />
            <span>{formatDay(from)} — {formatDay(to)}</span>
          </div>
        )}
        <button
          type="button"
          className="adminGhostBtn adminReportRefresh"
          onClick={() => void loadReport(from, to)}
          disabled={loading}
          aria-label="Actualizar informe"
        >
          <RefreshCw size={15} className={loading ? "isSpinning" : ""} />
        </button>
      </div>

      {error && (
        <div className="adminNotice isError" role="alert">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {loading && !report && (
        <div className="adminEmpty">
          <Loader2 size={28} className="isSpinning" />
          <h3>Preparando tu informe...</h3>
        </div>
      )}

      {report && (
        <>
          <div className="adminReportApplied">
            <span>
              <CalendarDays size={14} /> Rango aplicado: <b>{formatDay(report.from)}</b> — <b>{formatDay(report.to)}</b>
            </span>
            <small>{report.ordersCount} pedido(s) confirmado(s) en el período{loading ? " · actualizando..." : ""}</small>
          </div>

          <div className="adminReportStats">
            <article className="adminStatCard">
              <div className="adminStatTop">
                <span>Ventas confirmadas</span>
                <div className="adminStatIcon blue"><TrendingUp size={18} /></div>
              </div>
              <strong>{formatPrice(report.salesTotal)}</strong>
              <p>{report.ordersCount} pedido(s) confirmado(s)</p>
            </article>
            <article className="adminStatCard">
              <div className="adminStatTop">
                <span>Cobros recibidos</span>
                <div className="adminStatIcon green"><Wallet size={18} /></div>
              </div>
              <strong>{formatPrice(report.paymentsTotal)}</strong>
              <p>{report.paymentsCount} abono(s) o pago(s) en el período</p>
            </article>
            <article className="adminStatCard">
              <div className="adminStatTop">
                <span>Cuentas por cobrar</span>
                <div className="adminStatIcon rose"><Clock size={18} /></div>
              </div>
              <strong>{formatPrice(report.receivableTotal)}</strong>
              <p>{report.receivableCount} cuenta(s) pendiente(s) al día de hoy</p>
            </article>
            <article className="adminStatCard">
              <div className="adminStatTop">
                <span>Ganancia bruta estimada</span>
                <div className="adminStatIcon gold"><BarChart3 size={18} /></div>
              </div>
              <strong>{formatPrice(report.grossProfit)}</strong>
              <p>{report.marginPct !== null ? `Margen ${report.marginPct.toFixed(1)}%` : "Sin ventas en el período"}</p>
            </article>
            <article className="adminStatCard">
              <div className="adminStatTop">
                <span>Costo de ventas</span>
                <div className="adminStatIcon rose"><CreditCard size={18} /></div>
              </div>
              <strong>{formatPrice(report.cogs)}</strong>
              <p>según los costos registrados por presentación</p>
            </article>
            <article className="adminStatCard">
              <div className="adminStatTop">
                <span>Ticket promedio</span>
                <div className="adminStatIcon blue"><FileText size={18} /></div>
              </div>
              <strong>{formatPrice(report.averageTicket)}</strong>
              <p>{report.newCustomersCount} cliente(s) nuevo(s) en el período</p>
            </article>
            <article className="adminStatCard">
              <div className="adminStatTop">
                <span>Descuentos</span>
                <div className="adminStatIcon gold"><FileText size={18} /></div>
              </div>
              <strong>{formatPrice(report.discounts)}</strong>
              <p>aplicados en los pedidos del rango</p>
            </article>
            <article className="adminStatCard">
              <div className="adminStatTop">
                <span>Inventario valorizado</span>
                <div className="adminStatIcon green"><BarChart3 size={18} /></div>
              </div>
              <strong>{formatPrice(report.inventoryValue)}</strong>
              <p>{report.inventoryUnits} unidades · {report.inventoryProducts} productos · {report.lowStock} con stock bajo</p>
            </article>
            <article className="adminStatCard">
              <div className="adminStatTop">
                <span>Compras del período</span>
                <div className="adminStatIcon blue"><Truck size={18} /></div>
              </div>
              <strong>{formatPrice(report.purchasesTotal)}</strong>
              <p>{report.purchasesCount} compra(s) confirmada(s) por fecha de compra</p>
            </article>
            <article className="adminStatCard">
              <div className="adminStatTop">
                <span>Proveedores del período</span>
                <div className="adminStatIcon gold"><Users size={18} /></div>
              </div>
              <strong>{report.purchasesBySupplier.length}</strong>
              <p>proveedores con compras confirmadas</p>
            </article>
          </div>

          {(report.itemsWithoutCost > 0 || report.productsWithoutCost > 0) && (
            <div className="adminWarning adminReportWarning" role="alert">
              <AlertTriangle size={18} />
              <p>
                {report.itemsWithoutCost > 0 ? `${report.itemsWithoutCost} artículo(s) vendidos sin costo registrado; ` : ""}
                {report.productsWithoutCost > 0 ? `${report.productsWithoutCost} producto(s) con stock y sin costo. ` : ""}
                La ganancia bruta puede estar sobreestimada. Completa el costo por presentación para obtener un margen exacto.
              </p>
              <button type="button" className="adminOutlineBtn" onClick={onOpenProducts}>Completar costos</button>
            </div>
          )}

          {report.itemsWithoutCost > 0 && (
            <p className="adminReportFootnote">* La ganancia de los productos marcados con asterisco es parcial porque falta el costo de al menos una presentación vendida.</p>
          )}

          <div className="adminReportTwoCols">
            <section className="adminPanel">
              <div className="adminPanelHead">
                <div>
                  <span>DETALLE DE COBROS</span>
                  <h2>Cobros por medio de pago</h2>
                </div>
                <small className="adminPanelMeta">{formatPrice(report.paymentsTotal)} · {report.paymentsCount} cobro(s)</small>
              </div>
              {report.payments.length === 0 ? (
                <p className="adminHintText">No hay cobros registrados en este período.</p>
              ) : (
                <div className="adminPaymentMethods reportMethods">
                  {report.payments.map((payment) => {
                    const pct = report.paymentsTotal > 0 ? (payment.total / report.paymentsTotal) * 100 : 0;
                    const open = expandedMethod === payment.method;
                    const lines = report.paymentsList.filter((line) => line.method === payment.method);
                    return (
                      <div key={payment.method} className="adminMethodBlock">
                        <button
                          type="button"
                          className={`adminMethodRow ${open ? "isOpen" : ""}`}
                          onClick={() => setExpandedMethod(open ? null : payment.method)}
                          title="Ver detalle de este medio de pago"
                        >
                          <span>{METHOD_LABELS[payment.method]}</span>
                          <i><b style={{ width: `${Math.max(2, pct)}%` }} /></i>
                          <small>{payment.count}</small>
                          <strong>{formatPrice(payment.total)}</strong>
                          <em>{pct.toFixed(0)}%</em>
                        </button>
                        {open && (
                          <div className="adminMethodDetail">
                            {lines.length === 0 ? (
                              <small className="adminHintText">Sin detalle disponible.</small>
                            ) : lines.map((line) => (
                              <div key={line.id}>
                                <b>{line.code}</b>
                                <span>{line.customerName}</span>
                                <small>{formatDateTime(line.createdAt)}</small>
                                <small>{line.account}</small>
                                <strong>{formatPrice(line.amount)}</strong>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
              {report.paymentsByAccount.length > 0 && (
                <>
                  <div className="adminReportDivider" />
                  <span className="adminReportSubtitle">POR CUENTA DE COBRO</span>
                  <div className="adminAccountBreakdown">
                    {report.paymentsByAccount.map((group) => (
                      <div key={`${group.method}-${group.account}`}>
                        <span>{METHOD_LABELS[group.method]} <small>{group.account}</small></span>
                        <small>{group.count}</small>
                        <strong>{formatPrice(group.total)}</strong>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>

            <section className="adminPanel">
              <div className="adminPanelHead">
                <div>
                  <span>COMPORTAMIENTO DEL PERÍODO</span>
                  <h2>Ventas por canal</h2>
                </div>
                <button type="button" className="adminTextBtn" onClick={onOpenCustomers}>
                  Gestionar cartera
                </button>
              </div>
              {report.channels.length === 0 ? (
                <p className="adminHintText">Sin ventas confirmadas en el período.</p>
              ) : (
                <div className="adminPaymentMethods reportMethods">
                  {report.channels.map((channel) => {
                    const pct = report.salesTotal > 0 ? (channel.total / report.salesTotal) * 100 : 0;
                    return (
                      <div key={channel.channel} className="adminMethodRow static">
                        <span>{channel.label}</span>
                        <i><b style={{ width: `${Math.max(2, pct)}%` }} /></i>
                        <small>{channel.count}</small>
                        <strong>{formatPrice(channel.total)}</strong>
                        <em>{pct.toFixed(0)}%</em>
                      </div>
                    );
                  })}
                </div>
              )}
              <div className="adminReportMiniGrid">
                <div><small>Clientes nuevos</small><b>{report.newCustomersCount}</b></div>
                <div><small>Por cobrar</small><b>{formatPrice(report.receivableTotal)}</b></div>
                <div><small>Stock bajo</small><b>{report.lowStock}</b></div>
              </div>
              <div className="adminReportDivider" />
              <div className="adminChannelNote">
                <Users size={17} />
                <p>
                  Toda venta confirmada se registra con su canal de origen. Cuando actives la venta manual en una fase posterior, también se verá reflejada aquí.
                </p>
              </div>
            </section>
          </div>

          <section className="adminPanel adminReportPanelFull">
            <div className="adminPanelHead">
              <div>
                <span>CARTERA AL DÍA DE HOY</span>
                <h2>Cuentas por cobrar</h2>
              </div>
              <button type="button" className="adminTextBtn" onClick={onOpenCustomers}>
                Ver clientes <Wallet size={14} />
              </button>
            </div>
            <div className="adminAgingGrid">
              <div><small>0–15 días</small><b>{formatPrice(report.aging.d0_15)}</b><em>{report.aging.c0_15} cuenta(s)</em></div>
              <div><small>16–30 días</small><b>{formatPrice(report.aging.d16_30)}</b><em>{report.aging.c16_30} cuenta(s)</em></div>
              <div><small>31–60 días</small><b>{formatPrice(report.aging.d31_60)}</b><em>{report.aging.c31_60} cuenta(s)</em></div>
              <div className="isLate"><small>Más de 60 días</small><b>{formatPrice(report.aging.d60)}</b><em>{report.aging.c60} cuenta(s)</em></div>
            </div>
            {report.debtors.length === 0 ? (
              <p className="adminHintText">No hay cuentas pendientes. Todo está cobrado.</p>
            ) : (
              <div className="adminDebtorsReport">
                {report.debtors.map((debtor) => (
                  <div key={debtor.code}>
                    <span>
                      <b>{debtor.customerName}</b>
                      <small>{debtor.code} · {debtor.customerPhone || "sin teléfono"} · confirmado {formatDateTime(debtor.confirmedAt)}{debtor.paidTotal > 0 ? ` · abonó ${formatPrice(debtor.paidTotal)}` : ""}</small>
                    </span>
                    <em className={debtor.days > 30 ? "isLate" : ""}>{debtor.days} día(s)</em>
                    <strong>{formatPrice(debtor.balance)}</strong>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="adminPanel adminReportPanelFull">
            <div className="adminPanelHead">
              <div>
                <span>ABASTECIMIENTO DEL PERÍODO</span>
                <h2>Compras y proveedores</h2>
              </div>
              <small className="adminPanelMeta">{report.purchasesCount} compra(s) · {formatPrice(report.purchasesTotal)}</small>
            </div>
            {report.purchasesList.length === 0 ? (
              <p className="adminHintText">No hay compras confirmadas en este período. Registra y confirma compras desde Compras.</p>
            ) : (
              <div className="adminReportPurchases">
                <div className="adminPurchaseSupplierBreakdown">
                  <span className="adminReportSubtitle">POR PROVEEDOR</span>
                  {report.purchasesBySupplier.map((supplier) => (
                    <div key={supplier.supplier}>
                      <span>{supplier.supplier}</span>
                      <small>{supplier.count} compra(s)</small>
                      <strong>{formatPrice(supplier.total)}</strong>
                    </div>
                  ))}
                </div>
                <div className="adminPurchasesListReport">
                  <div className="isHeader"><span>Fecha compra</span><span>Compra / proveedor</span><span>Unidades</span><span>Valor</span></div>
                  {report.purchasesList.map((purchase) => (
                    <div key={purchase.id}>
                      <span>{formatDay(purchase.purchasedAt)}</span>
                      <span>
                        <b>{purchase.number}</b>
                        <small>{purchase.supplier}{purchase.note ? ` · ${purchase.note}` : ""}</small>
                      </span>
                      <span>{purchase.itemsCount} u</span>
                      <strong>{formatPrice(purchase.total)}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <p className="adminReportFootnote">Se muestran compras confirmadas según su fecha de compra. Son adquisiciones de inventario: no son gastos operativos ni reemplazan el costo de ventas.</p>
          </section>

          <div className="adminReportTwoCols">
            <section className="adminPanel">
              <div className="adminPanelHead">
                <div>
                  <span>RANKING DEL PERÍODO</span>
                  <h2>Productos más vendidos</h2>
                </div>
                <small className="adminPanelMeta">Top {report.topProducts.length}</small>
              </div>
              {report.topProducts.length === 0 ? (
                <p className="adminHintText">Sin ventas confirmadas en el período.</p>
              ) : (
                <div className="adminTopList reportTopProducts">
                  {report.topProducts.map((product, index) => (
                    <div key={product.productId || product.productName}>
                      <span><i>{index + 1}</i><b>{product.productName}</b><small>{product.qty} u · {formatPrice(product.revenue)} ingresos</small></span>
                      <em>+{formatPrice(product.profit)}{product.costComplete ? "" : "*"}</em>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="adminPanel">
              <div className="adminPanelHead">
                <div>
                  <span>MOVIMIENTOS RECIENTES</span>
                  <h2>Últimos cobros del período</h2>
                </div>
                <small className="adminPanelMeta">{report.paymentsList.length} movimiento(s)</small>
              </div>
              {report.paymentsList.length === 0 ? (
                <p className="adminHintText">Sin cobros en el período.</p>
              ) : (
                <div className="adminPaymentsListReport">
                  <div className="isHeader"><span>Fecha</span><span>Pedido / cliente</span><span>Medio / cuenta</span><span>Valor</span></div>
                  {report.paymentsList.map((payment) => (
                    <div key={payment.id}>
                      <span>{formatDateTime(payment.createdAt)}</span>
                      <span><b>{payment.code}</b><small>{payment.customerName}</small></span>
                      <span>{METHOD_LABELS[payment.method]}<small>{payment.account}</small></span>
                      <strong>{formatPrice(payment.amount)}</strong>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </section>
  );
}
