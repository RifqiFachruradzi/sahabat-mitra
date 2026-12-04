import type { DriverCost, UnitCost } from "./types";

/** Harga kendaraan (sebelum pajak), PPnBM & biaya surat acuan per tipe unit */
export const UNIT_PRICE_REF: Record<string, { brand: string; model: string; price: number; ppnbmPct: number; docFee: number }> = {
  Pickup: { brand: "Mitsubishi", model: "L300", price: 165_000_000, ppnbmPct: 0, docFee: 5_500_000 },
  "Box Truck": { brand: "Isuzu", model: "Elf NMR", price: 290_000_000, ppnbmPct: 0, docFee: 7_000_000 },
  "Double Cabin 4x4": { brand: "Toyota", model: "Hilux", price: 400_000_000, ppnbmPct: 0, docFee: 9_000_000 },
  MPV: { brand: "Toyota", model: "Innova Zenix", price: 370_000_000, ppnbmPct: 6, docFee: 8_500_000 },
  "Sedan Eksekutif": { brand: "Toyota", model: "Camry", price: 560_000_000, ppnbmPct: 15, docFee: 12_000_000 },
  Minibus: { brand: "Toyota", model: "Hiace", price: 470_000_000, ppnbmPct: 0, docFee: 10_000_000 },
};

export function defaultUnitCost(unitType: string, year = new Date().getFullYear()): UnitCost {
  const ref = UNIT_PRICE_REF[unitType] ?? { brand: "", model: "", price: 0, ppnbmPct: 0, docFee: 0 };
  return {
    unitType,
    brand: ref.brand,
    model: ref.model,
    year,
    basis: "OTR",
    price: ref.price,
    discountPct: 3,
    ppnbmPct: ref.ppnbmPct,
    ppnPct: 11,
    ppnCapitalized: true,
    docFee: ref.docFee,
    usefulLifeMonths: 60,
    residualPct: 30,
    interestRate: 9,
    insuranceRate: 2.5,
    serviceRate: 3,
    opexRate: 2,
    workDays: 26,
  };
}

export function defaultDriverCost(topDays = 30): DriverCost {
  return {
    wageType: "UMK",
    region: "DKI Jakarta",
    baseWage: 5_400_000,
    bpjsPct: 10.24,
    attendanceAllowance: 500_000,
    phoneAllowance: 150_000,
    uniformPerYear: 1_200_000,
    idCardPerYear: 120_000,
    toolPerYear: 600_000,
    overheadPct: 5,
    interestTopRate: 9,
    topDays,
  };
}
