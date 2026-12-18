import type { DriverCost, UnitCost } from "./types";

/**
 * Harga kendaraan (sebelum pajak), PPnBM & biaya surat ACUAN per tipe unit.
 * Angka contoh untuk nilai awal cost structure — sesuaikan dengan harga dealer aktual.
 * Tipe COP (Car Ownership Program) memakai acuan yang sama dengan tipe dasarnya.
 */
type Ref = { brand: string; model: string; price: number; ppnbmPct: number; docFee: number };
const passenger: Ref = { brand: "Toyota", model: "Innova Zenix 2.0 G", price: 370_000_000, ppnbmPct: 6, docFee: 8_500_000 };
const evPassenger: Ref = { brand: "Wuling", model: "Cloud EV", price: 400_000_000, ppnbmPct: 0, docFee: 6_000_000 };
const truckMedium: Ref = { brand: "Hino", model: "Ranger FG", price: 850_000_000, ppnbmPct: 0, docFee: 15_000_000 };
const motor: Ref = { brand: "Honda", model: "Vario 160", price: 28_000_000, ppnbmPct: 0, docFee: 1_500_000 };
export const UNIT_PRICE_REF: Record<string, Ref> = {
  Passenger: passenger,
  "Passenger (COP)": passenger,
  "EV - Passenger": evPassenger,
  "EV - Passenger (COP)": evPassenger,
  "Commercial car": { brand: "Mitsubishi", model: "L300 Pick Up", price: 165_000_000, ppnbmPct: 0, docFee: 5_500_000 },
  "Blind Van": { brand: "Daihatsu", model: "Gran Max Blind Van", price: 190_000_000, ppnbmPct: 0, docFee: 5_500_000 },
  "EV - Blind Van": { brand: "DFSK", model: "Gelora E Blind Van", price: 470_000_000, ppnbmPct: 0, docFee: 6_000_000 },
  "4x4": { brand: "Toyota", model: "Hilux Double Cabin 4x4", price: 400_000_000, ppnbmPct: 0, docFee: 9_000_000 },
  "Truck - Small": { brand: "Isuzu", model: "Traga", price: 250_000_000, ppnbmPct: 0, docFee: 6_000_000 },
  "Truck - Light": { brand: "Isuzu", model: "Elf NMR", price: 330_000_000, ppnbmPct: 0, docFee: 7_000_000 },
  "Truck - Medium": truckMedium,
  "Truck - Medium (COP)": truckMedium,
  "Truck - Heavy": { brand: "Hino", model: "500 FM 280 JD", price: 1_400_000_000, ppnbmPct: 0, docFee: 22_000_000 },
  "EV - Truck": { brand: "Mitsubishi Fuso", model: "eCanter", price: 1_100_000_000, ppnbmPct: 0, docFee: 12_000_000 },
  "Sepeda Motor": motor,
  "Sepeda Motor (COP)": motor,
  "EV - Sepeda Motor": { brand: "Gesits", model: "G1", price: 30_000_000, ppnbmPct: 0, docFee: 1_000_000 },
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
