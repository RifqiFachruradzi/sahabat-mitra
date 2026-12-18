"use client";
import { useMemo } from "react";
import { useStore } from "./store";
import type { ItemKind } from "./types";

export function useOptions() {
  const customers = useStore((s) => s.customers);
  const segments = useStore((s) => s.segments);
  const contracts = useStore((s) => s.contracts);
  return useMemo(
    () => ({
      activeCustomers: customers
        .filter((c) => c.status === "active")
        .map((c) => ({ value: c.id, label: `${c.code} - ${c.name}` })),
      allCustomers: customers.map((c) => ({ value: c.id, label: `${c.code} - ${c.name}` })),
      segments: segments.map((s) => ({ value: s.id, label: `${s.code} - ${s.name}` })),
      activeContracts: contracts
        .filter((k) => k.status === "active")
        .map((k) => ({
          value: k.id,
          label: `${k.no} - ${customers.find((c) => c.id === k.customerId)?.name ?? ""}`,
        })),
    }),
    [customers, segments, contracts],
  );
}

/** Kelompok & tipe unit rental */
export const UNIT_TYPE_GROUPS: { label: string; types: string[] }[] = [
  { label: "Passenger", types: ["Passenger", "Passenger (COP)", "EV - Passenger", "EV - Passenger (COP)"] },
  { label: "Commercial car", types: ["Commercial car"] },
  { label: "Blind van", types: ["Blind Van", "EV - Blind Van"] },
  { label: "4x4", types: ["4x4"] },
  { label: "Truck", types: ["Truck - Medium", "Truck - Medium (COP)", "Truck - Light", "Truck - Heavy", "Truck - Small", "EV - Truck"] },
  { label: "Sepeda Motor", types: ["Sepeda Motor", "Sepeda Motor (COP)", "EV - Sepeda Motor"] },
];
export const UNIT_TYPES = UNIT_TYPE_GROUPS.flatMap((g) => g.types);

/** Pilihan tipe unit berkelompok; nilai lama yang tidak ada di daftar tetap ditampilkan */
export function unitTypeGroups(current?: string) {
  const groups = UNIT_TYPE_GROUPS.map((g) => ({ label: g.label, options: g.types.map((t) => ({ value: t, label: t })) }));
  if (current && !UNIT_TYPES.includes(current)) groups.push({ label: "Tipe lama", options: [{ value: current, label: current }] });
  return groups;
}

/** Tipe Tenaga Kerja Alih Daya */
export const MANPOWER_TYPES = ["Driver Truck", "Driver Passenger", "Helper", "Cleaning Service"];

/** Pilihan tipe berkelompok sesuai jenis; nilai lama yang tidak ada di daftar tetap ditampilkan */
export function typeGroups(kind: ItemKind | undefined, current?: string) {
  if (kind !== "driver") return unitTypeGroups(current);
  const groups = [{ label: "Tenaga Kerja Alih Daya", options: MANPOWER_TYPES.map((t) => ({ value: t, label: t })) }];
  if (current && !MANPOWER_TYPES.includes(current)) groups.push({ label: "Tipe lama", options: [{ value: current, label: current }] });
  return groups;
}

/** Tipe saat jenis diganti: pertahankan bila masih valid, selain itu tipe pertama */
export function typeForKind(kind: ItemKind, current?: string) {
  const list = kind === "driver" ? MANPOWER_TYPES : UNIT_TYPES;
  return current && list.includes(current) ? current : list[0];
}

export { UNIT_PRICE_REF, defaultUnitCost, defaultDriverCost } from "./vehicle";
