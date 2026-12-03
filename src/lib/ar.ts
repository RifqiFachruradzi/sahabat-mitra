import type {
  Acquisition,
  BucketKey,
  Contract,
  CostStructure,
  DataState,
  EclSettings,
  Invoice,
  Payment,
} from "./types";
import { daysBetween, todayISO } from "./format";

export const BUCKETS: { key: BucketKey; label: string; min: number; max: number }[] = [
  { key: "current", label: "Belum Jatuh Tempo", min: -Infinity, max: 0 },
  { key: "d1_30", label: "1-30 Hari", min: 1, max: 30 },
  { key: "d31_60", label: "31-60 Hari", min: 31, max: 60 },
  { key: "d61_90", label: "61-90 Hari", min: 61, max: 90 },
  { key: "d91_180", label: "91-180 Hari", min: 91, max: 180 },
  { key: "d181_365", label: "181-365 Hari", min: 181, max: 365 },
  { key: "d365", label: "> 365 Hari", min: 366, max: Infinity },
];

export const DEFAULT_ECL: EclSettings = {
  rates: {
    current: 0.5,
    d1_30: 2,
    d31_60: 5,
    d61_90: 12,
    d91_180: 30,
    d181_365: 60,
    d365: 100,
  },
  forwardLooking: 5,
  individual: {},
};

export const bucketOf = (daysOverdue: number): BucketKey =>
  BUCKETS.find((b) => daysOverdue >= b.min && daysOverdue <= b.max)!.key;

export const invoiceSubtotal = (inv: Invoice) =>
  inv.lines.reduce((s, l) => s + l.qty * l.price, 0);
export const invoiceTax = (inv: Invoice) =>
  Math.round((invoiceSubtotal(inv) * inv.taxPct) / 100);
export const invoiceTotal = (inv: Invoice) => invoiceSubtotal(inv) + invoiceTax(inv);

export const contractMonthly = (c: Contract) =>
  c.items.reduce((s, i) => s + i.qty * i.price, 0);
export const contractUnits = (c: Contract) => c.items.reduce((s, i) => s + i.qty, 0);

/** Rincian perhitungan harga perolehan kendaraan per unit */
export function acquisitionCalc(a: Acquisition) {
  const discount = Math.round((a.price * a.discountPct) / 100);
  const afterDiscount = a.price - discount;
  const ppnbm = Math.round((afterDiscount * a.ppnbmPct) / 100);
  const dpp = afterDiscount + ppnbm;
  const ppn = Math.round((dpp * a.ppnPct) / 100);
  const docs = a.basis === "OTR" ? a.docFee : 0;
  const total = dpp + (a.ppnCapitalized ? ppn : 0) + docs;
  const residual = Math.round((total * a.residualPct) / 100);
  const depreciable = total - residual;
  const life = Math.max(1, a.usefulLifeMonths);
  const depMonthly = Math.round(depreciable / life / 1000) * 1000;
  return { discount, afterDiscount, ppnbm, dpp, ppn, docs, total, residual, depreciable, depMonthly, invoiceTotal: dpp + ppn + docs };
}

/** Sinkronkan baris biaya otomatis (depresiasi & komponen berbasis %) dengan harga perolehan */
export function syncCostLines(cs: CostStructure): CostStructure {
  if (!cs.acquisition) return cs;
  const c = acquisitionCalc(cs.acquisition);
  return {
    ...cs,
    lines: cs.lines.map((l) => {
      if (l.category === "depresiasi") return { ...l, pct: undefined, amount: c.depMonthly };
      if (l.pct && l.pct > 0) return { ...l, amount: Math.round((c.total * l.pct) / 100 / 12 / 1000) * 1000 };
      return l;
    }),
  };
}

export const costTotal = (cs: CostStructure) => cs.lines.reduce((s, l) => s + l.amount, 0);
export const costPrice = (cs: CostStructure) =>
  Math.round(costTotal(cs) / (1 - cs.marginPct / 100) / 1000) * 1000;

export const paymentAllocated = (p: Payment) =>
  p.allocations.reduce((s, a) => s + a.amount, 0);

export interface InvoiceView extends Invoice {
  subtotal: number;
  tax: number;
  total: number;
  paid: number;
  returned: number;
  outstanding: number;
  daysOverdue: number;
  bucket: BucketKey;
  displayStatus: "draft" | "cancelled" | "open" | "partial" | "overdue" | "paid" | "cleared";
  lastPayment?: string;
}

export function buildInvoiceViews(
  data: Pick<DataState, "invoices" | "payments" | "returs">,
  asOf = todayISO(),
): InvoiceView[] {
  const paidMap = new Map<string, number>();
  const lastPay = new Map<string, string>();
  for (const p of data.payments) {
    if (p.date > asOf) continue;
    for (const a of p.allocations) {
      paidMap.set(a.invoiceId, (paidMap.get(a.invoiceId) || 0) + a.amount);
      if (!lastPay.get(a.invoiceId) || lastPay.get(a.invoiceId)! < p.date)
        lastPay.set(a.invoiceId, p.date);
    }
  }
  const retMap = new Map<string, number>();
  for (const r of data.returs) {
    if (r.status !== "approved" || r.date > asOf) continue;
    retMap.set(r.invoiceId, (retMap.get(r.invoiceId) || 0) + r.amount);
  }
  return data.invoices.map((inv) => {
    const subtotal = invoiceSubtotal(inv);
    const tax = invoiceTax(inv);
    const total = subtotal + tax;
    const paid = paidMap.get(inv.id) || 0;
    const returned = retMap.get(inv.id) || 0;
    const outstanding =
      inv.status === "posted" ? Math.max(0, total - paid - returned - (inv.writeOff || 0)) : 0;
    const daysOverdue = daysBetween(inv.dueDate, asOf);
    let displayStatus: InvoiceView["displayStatus"];
    if (inv.status === "draft") displayStatus = "draft";
    else if (inv.status === "cancelled") displayStatus = "cancelled";
    else if (outstanding <= 0) displayStatus = inv.clearedAt ? "cleared" : "paid";
    else if (daysOverdue > 0) displayStatus = "overdue";
    else if (paid + returned > 0) displayStatus = "partial";
    else displayStatus = "open";
    return {
      ...inv,
      subtotal,
      tax,
      total,
      paid,
      returned,
      outstanding,
      daysOverdue,
      bucket: bucketOf(daysOverdue),
      displayStatus,
      lastPayment: lastPay.get(inv.id),
    };
  });
}

export type AgingRow = { customerId: string; total: number } & Record<BucketKey, number>;

export function agingByCustomer(views: InvoiceView[]): AgingRow[] {
  const map = new Map<string, AgingRow>();
  for (const v of views) {
    if (v.outstanding <= 0) continue;
    let row = map.get(v.customerId);
    if (!row) {
      row = {
        customerId: v.customerId,
        total: 0,
        current: 0,
        d1_30: 0,
        d31_60: 0,
        d61_90: 0,
        d91_180: 0,
        d181_365: 0,
        d365: 0,
      };
      map.set(v.customerId, row);
    }
    row[v.bucket] += v.outstanding;
    row.total += v.outstanding;
  }
  return [...map.values()].sort((a, b) => b.total - a.total);
}

export function bucketTotals(views: InvoiceView[]) {
  const t = Object.fromEntries(BUCKETS.map((b) => [b.key, 0])) as Record<BucketKey, number>;
  for (const v of views) if (v.outstanding > 0) t[v.bucket] += v.outstanding;
  return t;
}

export interface EclLine {
  customerId: string;
  bucket: BucketKey;
  exposure: number;
  rate: number;
  ecl: number;
  individual: boolean;
}

/** Simplified approach PSAK 71 (provision matrix) dengan penyesuaian forward-looking */
export function computeEcl(views: InvoiceView[], s: EclSettings) {
  const lines: EclLine[] = [];
  const fl = 1 + s.forwardLooking / 100;
  for (const v of views) {
    if (v.outstanding <= 0) continue;
    const ind = s.individual[v.customerId];
    const individual = ind !== undefined && ind !== null;
    const rate = individual ? ind : Math.min(100, s.rates[v.bucket] * fl);
    lines.push({
      customerId: v.customerId,
      bucket: v.bucket,
      exposure: v.outstanding,
      rate,
      ecl: (v.outstanding * rate) / 100,
      individual,
    });
  }
  const total = lines.reduce((a, l) => a + l.ecl, 0);
  const exposure = lines.reduce((a, l) => a + l.exposure, 0);
  return { lines, total, exposure };
}

/** Days Sales Outstanding (90 hari terakhir) */
export function dso(views: InvoiceView[], asOf = todayISO()) {
  const sales90 = views
    .filter((v) => v.status === "posted" && daysBetween(v.date, asOf) <= 90 && v.date <= asOf)
    .reduce((s, v) => s + v.total, 0);
  const ar = views.reduce((s, v) => s + v.outstanding, 0);
  return sales90 > 0 ? (ar / sales90) * 90 : 0;
}
