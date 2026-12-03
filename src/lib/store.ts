"use client";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useMemo } from "react";
import type { CollectionKey, DataState, EclSettings, Settings } from "./types";
import { buildSeed } from "./seed";
import { DEFAULT_ECL, buildInvoiceViews, syncCostLines } from "./ar";
import { defaultAcquisition } from "./vehicle";

const SEED_ECL: EclSettings = { ...DEFAULT_ECL, individual: { "cus-7": 75 } };

type Item<K extends CollectionKey> = DataState[K][number];

interface Store extends DataState {
  settings: Settings;
  ecl: EclSettings;
  upsert: <K extends CollectionKey>(key: K, item: Item<K>) => void;
  patch: <K extends CollectionKey>(key: K, id: string, partial: Partial<Item<K>>) => void;
  remove: <K extends CollectionKey>(key: K, id: string) => void;
  setEcl: (e: EclSettings) => void;
  setSettings: (s: Settings) => void;
  resetDemo: () => void;
  clearAll: () => void;
}

const empty: DataState = {
  segments: [],
  customers: [],
  deals: [],
  quotations: [],
  costStructures: [],
  contracts: [],
  units: [],
  drivers: [],
  deployments: [],
  otherCosts: [],
  invoices: [],
  returs: [],
  payments: [],
  eclPostings: [],
};

export const useStore = create<Store>()(
  persist(
    (set) => ({
      ...buildSeed(),
      settings: { companyName: "PT Sahabat Mitra Transportasi", taxPct: 11 },
      ecl: SEED_ECL,
      upsert: (key, item) =>
        set((s) => {
          const list = s[key] as { id: string }[];
          const exists = list.some((x) => x.id === (item as { id: string }).id);
          return {
            [key]: exists
              ? list.map((x) => (x.id === (item as { id: string }).id ? item : x))
              : [...list, item],
          } as Partial<Store>;
        }),
      patch: (key, id, partial) =>
        set((s) => ({
          [key]: (s[key] as { id: string }[]).map((x) => (x.id === id ? { ...x, ...partial } : x)),
        }) as Partial<Store>),
      remove: (key, id) =>
        set((s) => ({
          [key]: (s[key] as { id: string }[]).filter((x) => x.id !== id),
        }) as Partial<Store>),
      setEcl: (ecl) => set({ ecl }),
      setSettings: (settings) => set({ settings }),
      resetDemo: () => set({ ...buildSeed(), ecl: SEED_ECL }),
      clearAll: () => set({ ...empty, ecl: DEFAULT_ECL }),
    }),
    {
      name: "arms-sahabat-mitra-v1",
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      version: 2,
      migrate: (persisted, version) => {
        const st = persisted as Store;
        if (version < 2 && st?.costStructures) {
          // v2: cost structure memiliki harga perolehan kendaraan
          st.costStructures = st.costStructures.map((cs) => {
            if (cs.acquisition) return cs;
            const unitType = st.quotations?.find((q) => q.id === cs.quotationId)?.items.find((i) => i.id === cs.quotationItemId)?.unitType ?? "";
            return syncCostLines({ ...cs, acquisition: defaultAcquisition(unitType) });
          });
        }
        return st;
      },
    },
  ),
);

export function useInvoiceViews(asOf?: string) {
  const invoices = useStore((s) => s.invoices);
  const payments = useStore((s) => s.payments);
  const returs = useStore((s) => s.returs);
  return useMemo(
    () => buildInvoiceViews({ invoices, payments, returs }, asOf),
    [invoices, payments, returs, asOf],
  );
}

export function useLookup() {
  const customers = useStore((s) => s.customers);
  const segments = useStore((s) => s.segments);
  const contracts = useStore((s) => s.contracts);
  const units = useStore((s) => s.units);
  const drivers = useStore((s) => s.drivers);
  return useMemo(() => {
    const m = <T extends { id: string }>(a: T[]) => new Map(a.map((x) => [x.id, x]));
    return {
      customer: m(customers),
      segment: m(segments),
      contract: m(contracts),
      unit: m(units),
      driver: m(drivers),
    };
  }, [customers, segments, contracts, units, drivers]);
}
