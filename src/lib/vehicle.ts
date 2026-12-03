import type { Acquisition } from "./types";

/** Harga kendaraan (sebelum pajak) & PPnBM acuan per tipe unit */
export const UNIT_PRICE_REF: Record<string, { price: number; ppnbmPct: number; docFee: number }> = {
  Pickup: { price: 165_000_000, ppnbmPct: 0, docFee: 5_500_000 },
  "Box Truck": { price: 290_000_000, ppnbmPct: 0, docFee: 7_000_000 },
  "Double Cabin 4x4": { price: 400_000_000, ppnbmPct: 0, docFee: 9_000_000 },
  MPV: { price: 370_000_000, ppnbmPct: 6, docFee: 8_500_000 },
  "Sedan Eksekutif": { price: 560_000_000, ppnbmPct: 15, docFee: 12_000_000 },
  Minibus: { price: 470_000_000, ppnbmPct: 0, docFee: 10_000_000 },
};

export function defaultAcquisition(unitType: string): Acquisition {
  const ref = UNIT_PRICE_REF[unitType] ?? { price: 0, ppnbmPct: 0, docFee: 0 };
  return {
    basis: "OTR",
    price: ref.price,
    discountPct: 3,
    ppnbmPct: ref.ppnbmPct,
    ppnPct: 11,
    ppnCapitalized: true,
    docFee: ref.docFee,
    usefulLifeMonths: 60,
    residualPct: 30,
  };
}
