import type { Gender, ItemKind } from "./types";

export const KIND_LABEL: Record<ItemKind, string> = {
  unit: "Long Term Rental",
  daily: "Short Term Rental",
  driver: "Tenaga Kerja Alih Daya",
};

/** Urutan tampilan: Long Term Rental, Short Term Rental, Tenaga Kerja Alih Daya */
export const KIND_ORDER: ItemKind[] = ["unit", "daily", "driver"];
export const KIND_OPTIONS = KIND_ORDER.map((k) => ({ value: k, label: KIND_LABEL[k] }));

export const durationUnit = (kind?: ItemKind) => (kind === "daily" ? "hari" : "bln");

/** Deskripsi singkat item */
export function itemLabel(it: { kind?: ItemKind; unitType: string; withDriver?: boolean }) {
  const kind = it.kind ?? "unit";
  if (kind === "driver") return `Tenaga Kerja Alih Daya - ${it.unitType}`;
  if (kind === "daily") return `Short Term Rental - ${it.unitType}`;
  return `Long Term Rental - ${it.unitType}${it.withDriver ? " + Driver" : ""}`;
}

export const GENDER_LABEL: Record<Gender, string> = { male: "Laki-laki", female: "Perempuan", any: "Bebas" };
export const GENDER_OPTIONS = (Object.keys(GENDER_LABEL) as Gender[]).map((g) => ({ value: g, label: GENDER_LABEL[g] }));

/** Ringkasan kebutuhan, mis. "2× Passenger, 1× Helper (7 hari)" */
export const itemsSummary = (items: { qty: number; unitType: string; kind?: ItemKind; duration?: number }[]) =>
  items.map((it) => `${it.qty}× ${it.unitType}${it.kind === "daily" ? ` (${it.duration} hari)` : ""}`).join(", ");
