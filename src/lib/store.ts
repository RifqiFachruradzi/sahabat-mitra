"use client";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useMemo } from "react";
import type { CollectionKey, DataState, EclSettings, Settings } from "./types";
import { buildSeed } from "./seed";
import { DEFAULT_ECL, buildInvoiceViews } from "./ar";

const SEED_ECL: EclSettings = { ...DEFAULT_ECL, individual: {} };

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
  vendors: [],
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
      ...empty,
      settings: { companyName: "PT Sahabat Mitra Transportasi", taxPct: 11 },
      ecl: DEFAULT_ECL,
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
      version: 6,
      migrate: (persisted, version) => {
        const st = persisted as Store;
        // v3: model Prospect (pengajuan & review) dan Cost Structure (unit/driver) baru.
        // Struktur lama tidak kompatibel, sehingga data diganti dengan data demo terbaru.
        // v5: aplikasi dimulai tanpa data. Contoh alur lengkap dapat dimuat dari menu Pengaturan.
        if (version < 5) return { ...st, ...empty, ecl: DEFAULT_ECL } as Store;
        // v6: master vendor (login/register vendor).
        return { ...st, vendors: st.vendors ?? [] } as Store;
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
  const vendors = useStore((s) => s.vendors);
  return useMemo(() => {
    const m = <T extends { id: string }>(a: T[]) => new Map(a.map((x) => [x.id, x]));
    return {
      customer: m(customers),
      segment: m(segments),
      contract: m(contracts),
      unit: m(units),
      driver: m(drivers),
      vendor: m(vendors),
    };
  }, [customers, segments, contracts, units, drivers, vendors]);
}
