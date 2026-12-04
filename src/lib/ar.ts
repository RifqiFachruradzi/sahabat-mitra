import type {
  BucketKey,
  DriverCost,
  UnitCost,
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

/** Nilai kontrak per bulan (rental harian tidak termasuk) */
export const contractMonthly = (c: Contract) =>
  c.items.reduce((s, i) => s + (i.kind === "daily" ? 0 : i.qty * i.price), 0);
/** Jumlah unit yang perlu di-deploy (unit & rental harian) */
export const contractUnits = (c: Contract) =>
  c.items.reduce((s, i) => s + (i.kind === "driver" ? 0 : i.qty), 0);
/** Jumlah driver yang perlu di-deploy */
export const contractDrivers = (c: Contract) =>
  c.items.reduce((s, i) => s + (i.kind === "driver" || i.withDriver ? i.qty : 0), 0);

const r1000 = (v: number) => Math.round(v / 1000) * 1000;

/** Perhitungan cost structure unit per bulan */
export function unitCostCalc(u: UnitCost, marginPct: number) {
  const discount = Math.round((u.price * u.discountPct) / 100);
  const afterDiscount = u.price - discount;
  const ppnbm = Math.round((afterDiscount * u.ppnbmPct) / 100);
  const dpp = afterDiscount + ppnbm;
  const ppn = Math.round((dpp * u.ppnPct) / 100);
  const docs = u.basis === "OTR" ? u.docFee : 0;
  const acquisition = dpp + (u.ppnCapitalized ? ppn : 0) + docs;
  const residual = Math.round((acquisition * u.residualPct) / 100);
  const life = Math.max(1, u.usefulLifeMonths);
  /** Rate depresiasi garis lurus per tahun (% dari harga perolehan) */
  const depRate = ((100 - u.residualPct) / life) * 12;
  const depreciation = r1000((acquisition - residual) / life);
  /** Bunga atas rata-rata nilai investasi */
  const interest = r1000((((acquisition + residual) / 2) * u.interestRate) / 100 / 12);
  const insurance = r1000((acquisition * u.insuranceRate) / 100 / 12);
  const service = r1000((acquisition * u.serviceRate) / 100 / 12);
  const opex = r1000((acquisition * u.opexRate) / 100 / 12);
  const cost = depreciation + interest + insurance + service + opex;
  const price = r1000(cost / (1 - Math.min(90, marginPct) / 100));
  const perDay = r1000(price / Math.max(1, u.workDays));
  return {
    discount, afterDiscount, ppnbm, dpp, ppn, docs, acquisition, residual, depRate,
    components: [
      { key: "dep", label: "Depresiasi", amount: depreciation },
      { key: "int", label: "Interest", amount: interest },
      { key: "ins", label: "Asuransi", amount: insurance },
      { key: "svc", label: "Service", amount: service },
      { key: "opex", label: "Opex", amount: opex },
    ],
    cost, margin: price - cost, price, perDay,
  };
}

/** Perhitungan cost structure driver per orang per bulan */
export function driverCostCalc(d: DriverCost, marginPct: number) {
  const bpjs = r1000((d.baseWage * d.bpjsPct) / 100);
  const uniform = r1000(d.uniformPerYear / 12);
  const idCard = r1000(d.idCardPerYear / 12);
  const tool = r1000(d.toolPerYear / 12);
  const subtotal = d.baseWage + bpjs + d.attendanceAllowance + d.phoneAllowance + uniform + idCard + tool;
  const overhead = r1000((subtotal * d.overheadPct) / 100);
  const interestTop = r1000((((subtotal + overhead) * d.interestTopRate) / 100) * (d.topDays / 365));
  const cost = subtotal + overhead + interestTop;
  const price = r1000(cost / (1 - Math.min(90, marginPct) / 100));
  return {
    components: [
      { key: "wage", label: `Upah (${d.wageType}${d.region ? " " + d.region : ""})`, amount: d.baseWage },
      { key: "bpjs", label: `BPJS ${d.bpjsPct}%`, amount: bpjs },
      { key: "att", label: "Tunjangan Kehadiran", amount: d.attendanceAllowance },
      { key: "phone", label: "Tunjangan Pulsa", amount: d.phoneAllowance },
      { key: "uni", label: "Seragam", amount: uniform },
      { key: "id", label: "ID Card", amount: idCard },
      { key: "tool", label: "Tool", amount: tool },
      { key: "oh", label: `Overhead ${d.overheadPct}%`, amount: overhead },
      { key: "top", label: `Interest TOP (${d.topDays} hari)`, amount: interestTop },
    ],
    subtotal, cost, margin: price - cost, price,
  };
}

/** Ringkasan biaya & harga jual sebuah cost structure */
export function costCalc(cs: CostStructure) {
  if (cs.unit) {
    const c = unitCostCalc(cs.unit, cs.marginPct);
    const daily = cs.kind === "daily";
    return { cost: c.cost, price: c.price, sellPrice: daily ? c.perDay : c.price, per: daily ? "hari" : "bulan" };
  }
  if (cs.driver) {
    const c = driverCostCalc(cs.driver, cs.marginPct);
    return { cost: c.cost, price: c.price, sellPrice: c.price, per: "bulan" };
  }
  return { cost: 0, price: 0, sellPrice: 0, per: "bulan" };
}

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
