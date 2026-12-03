export const uid = () =>
  Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

const idr = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});
const num = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

export const fmtIDR = (v: number) => idr.format(Math.round(v || 0));
export const fmtNum = (v: number) => num.format(Math.round(v || 0));
export const fmtCompact = (v: number) => {
  const a = Math.abs(v);
  if (a >= 1e12) return `Rp ${(v / 1e12).toFixed(2)} T`;
  if (a >= 1e9) return `Rp ${(v / 1e9).toFixed(2)} M`;
  if (a >= 1e6) return `Rp ${(v / 1e6).toFixed(1)} Jt`;
  return fmtIDR(v);
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export const fmtDate = (iso?: string) => {
  if (!iso) return "-";
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${String(d).padStart(2, "0")} ${MONTHS[m - 1]} ${y}`;
};
export const fmtPeriod = (p: string) => {
  const [y, m] = p.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
};

export const toISO = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};
export const todayISO = () => toISO(new Date());
export const parseISO = (s: string) => {
  const [y, m, d] = s.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (iso: string, n: number) => {
  const d = parseISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
};
export const addMonths = (iso: string, n: number) => {
  const d = parseISO(iso);
  d.setMonth(d.getMonth() + n);
  return toISO(d);
};
export const daysBetween = (a: string, b: string) =>
  Math.round((parseISO(b).getTime() - parseISO(a).getTime()) / 86400000);

export function nextNo(prefix: string, existing: { no: string }[], date = todayISO()) {
  const ym = date.slice(0, 7).replace("-", "");
  const base = `${prefix}/${ym}/`;
  const max = existing
    .filter((e) => e.no.startsWith(base))
    .map((e) => Number(e.no.slice(base.length)) || 0)
    .reduce((a, b) => Math.max(a, b), 0);
  return `${base}${String(max + 1).padStart(4, "0")}`;
}

/** Label sumbu grafik ringkas, mis. "600 Jt", "1,2 M" */
export const fmtAxis = (v: number) => {
  const a = Math.abs(v);
  if (a >= 1e9) return `${(v / 1e9).toLocaleString("id-ID", { maximumFractionDigits: 1 })} M`;
  if (a >= 1e6) return `${Math.round(v / 1e6)} Jt`;
  return String(v);
};
