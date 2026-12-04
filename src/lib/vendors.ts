import type { VendorCategory } from "./types";

export const VENDOR_CATEGORY: Record<VendorCategory, string> = {
  unit: "Penyedia Unit / Leasing",
  driver: "Penyedia Driver / Outsourcing",
  service: "Bengkel, Service & Mobilisasi",
  insurance: "Asuransi Kendaraan",
  other: "Lainnya",
};
export const VENDOR_CATEGORY_OPTIONS = (Object.keys(VENDOR_CATEGORY) as VendorCategory[]).map((k) => ({ value: k, label: VENDOR_CATEGORY[k] }));

/** Kode berikutnya, mis. CUS-0003 / VEN-0002 */
export function nextCode(prefix: string, list: { code: string }[]) {
  const max = list.reduce((m, x) => Math.max(m, Number(x.code.replace(/\D/g, "")) || 0), 0);
  return `${prefix}-${String(max + 1).padStart(4, "0")}`;
}
