import type { Contract, ContractItem, Deal, Deployment, Driver, Quotation, Unit } from "./types";
import { KIND_LABEL } from "./kinds";

export interface LampiranRow {
  jenis: string;
  tipe: string;
  /** Merk / model / tahun untuk unit, nama untuk tenaga kerja */
  detail: string;
  plate: string;
  /** Unit: nama driver; tenaga kerja: no. polisi unit yang dipegang */
  pair: string;
  area: string;
  start: string;
  price: number;
  per: "bln" | "hari";
  placed: boolean;
}

interface Src { units: Unit[]; drivers: Driver[]; deployments: Deployment[]; quotations: Quotation[]; deals: Deal[] }

/** Lampiran kontrak: satu baris per unit / tenaga kerja (termasuk yang belum ditempatkan) */
export function buildLampiran(k: Contract, s: Src): LampiranRow[] {
  const deps = s.deployments.filter((d) => d.contractId === k.id && d.type === "deploy");
  const lastDeploy = (pred: (d: Deployment) => boolean) => [...deps].reverse().find(pred);
  const q = s.quotations.find((x) => x.id === k.quotationId);
  const deal = s.deals.find((d) => d.id === q?.dealId);
  const reqArea = (it: ContractItem) =>
    deal?.items.find((x) => x.kind === (it.kind ?? "unit") && x.unitType === it.unitType && x.location)?.location
    ?? deal?.items.find((x) => x.location)?.location ?? "";

  const units = s.units.filter((u) => u.contractId === k.id);
  const drivers = s.drivers.filter((d) => d.contractId === k.id);
  const used = new Map<string, number>();
  const take = (it: ContractItem) => used.set(it.id, (used.get(it.id) ?? 0) + 1);
  const free = (it: ContractItem) => (used.get(it.id) ?? 0) < it.qty;

  // pasangkan entitas ke item: via itemId tercatat, lalu kecocokan tipe
  const unitItem = new Map<string, ContractItem>();
  for (const u of units) {
    const dep = lastDeploy((d) => d.unitId === u.id && !d.driverId) ?? lastDeploy((d) => d.unitId === u.id);
    const it = k.items.find((x) => x.id === dep?.itemId && free(x))
      ?? k.items.find((x) => (x.kind ?? "unit") !== "driver" && x.unitType === u.type && free(x));
    if (it) { unitItem.set(u.id, it); take(it); }
  }
  const driverItem = new Map<string, ContractItem>();
  for (const d of drivers) {
    const dep = lastDeploy((x) => x.driverId === d.id);
    const it = k.items.find((x) => x.id === dep?.itemId && free(x)) ?? k.items.find((x) => x.kind === "driver" && free(x));
    if (it) { driverItem.set(d.id, it); take(it); }
  }

  const rows: LampiranRow[] = [];
  for (const it of k.items) {
    const kind = it.kind ?? "unit";
    const base = { jenis: KIND_LABEL[kind], tipe: it.unitType, price: it.price, per: (kind === "daily" ? "hari" : "bln") as "bln" | "hari" };
    let n = 0;
    if (kind === "driver") {
      for (const d of drivers.filter((x) => driverItem.get(x.id) === it)) {
        const dep = lastDeploy((x) => x.driverId === d.id);
        const unit = s.units.find((u) => u.id === d.unitId);
        rows.push({ ...base, detail: d.name, plate: "", pair: unit ? unit.plate : "", area: dep?.area || reqArea(it), start: dep?.date ?? "", placed: true });
        n++;
      }
    } else {
      for (const u of units.filter((x) => unitItem.get(x.id) === it)) {
        const dep = lastDeploy((d) => d.unitId === u.id && !d.driverId) ?? lastDeploy((d) => d.unitId === u.id);
        const drv = s.drivers.find((d) => d.unitId === u.id);
        rows.push({ ...base, tipe: it.withDriver ? `${it.unitType} + Driver` : it.unitType, detail: `${u.brand} ${u.model} ${u.year}`, plate: u.plate, pair: drv?.name ?? "", area: dep?.area || reqArea(it), start: dep?.date ?? "", placed: true });
        n++;
      }
    }
    for (; n < it.qty; n++) rows.push({ ...base, detail: "", plate: "", pair: "", area: reqArea(it), start: "", placed: false });
  }
  return rows;
}
