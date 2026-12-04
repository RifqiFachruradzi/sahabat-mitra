"use client";
import { useMemo } from "react";
import { useStore } from "./store";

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

export const UNIT_TYPES = ["Pickup", "Box Truck", "Double Cabin 4x4", "MPV", "Sedan Eksekutif", "Minibus"];

export { UNIT_PRICE_REF, defaultUnitCost, defaultDriverCost } from "./vehicle";
