import type { ItemKind } from "./types";

export const KIND_LABEL: Record<ItemKind, string> = {
  unit: "Sewa Unit",
  driver: "Jasa Driver",
  daily: "Rental Harian",
};

export const KIND_OPTIONS = (Object.keys(KIND_LABEL) as ItemKind[]).map((k) => ({ value: k, label: KIND_LABEL[k] }));

export const durationUnit = (kind?: ItemKind) => (kind === "daily" ? "hari" : "bln");

/** Deskripsi singkat item */
export function itemLabel(it: { kind?: ItemKind; unitType: string; withDriver?: boolean }) {
  const kind = it.kind ?? "unit";
  if (kind === "driver") return "Jasa Driver";
  if (kind === "daily") return `Rental Harian ${it.unitType}`;
  return `Sewa ${it.unitType}${it.withDriver ? " + Driver" : ""}`;
}
