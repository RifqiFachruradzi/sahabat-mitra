import type { Contract, CostStructure, Customer, DataState, Deal, Driver, Invoice, OtherCost, Payment, Quotation, Retur, Segment, Unit, Vendor } from "./types";
import { addDays, addMonths, todayISO } from "./format";
import { costCalc, invoiceTotal } from "./ar";
import { defaultDriverCost, defaultUnitCost } from "./vehicle";
import { itemLabel } from "./kinds";

/** Master segment / bisnis area (referensi, bukan transaksi). */
export const SEGMENTS: Segment[] = [
  { id: "seg-log", code: "LOG", name: "Logistik & Distribusi", description: "Armada distribusi barang & last-mile", color: "#52525b" },
  { id: "seg-min", code: "MIN", name: "Pertambangan & Energi", description: "Kendaraan operasional site tambang", color: "#f47230" },
  { id: "seg-mfg", code: "MFG", name: "Manufaktur", description: "Kendaraan operasional pabrik & karyawan", color: "#00b894" },
  { id: "seg-fin", code: "FIN", name: "Korporasi & Keuangan", description: "Kendaraan eksekutif & pool kantor", color: "#f2a600" },
  { id: "seg-gov", code: "GOV", name: "Pemerintahan & BUMN", description: "Kontrak instansi pemerintah & BUMN", color: "#ee7fac" },
];

const ym = (d: string) => d.slice(0, 7).replace("-", "");
const docNo = (prefix: string, date: string) => `${prefix}/${ym(date)}/0001`;

/**
 * Data contoh: satu alur lengkap dari pengajuan customer sampai AR lunas & clear.
 * Pengajuan -> Review (Confirm) -> Cost Structure -> Penawaran -> Kontrak -> Deploy
 * -> Other Cost -> Invoice -> Retur -> Pembayaran -> Clearing.
 */
export function buildSeed(): DataState {
  const monthStart = todayISO().slice(0, 8) + "01";
  const start = addMonths(monthStart, -1); // kontrak mulai bulan lalu
  const dPengajuan = addDays(start, -40);
  const dReview = addDays(dPengajuan, 2);
  const dCost = addDays(dPengajuan, 4);
  const dQuo = addDays(dPengajuan, 6);
  const dWon = addDays(dPengajuan, 15);
  const dKontrak = addDays(start, -7);

  // 1. Master customer (input -> approve)
  const cDate = addDays(dPengajuan, -10);
  const customer: Customer = {
    id: "cus-1", code: "CUS-0001", name: "PT Contoh Logistik Nusantara", npwp: "01.234.567.8-012.000",
    siupNo: "9120001234567", aktaNo: "12", aktaDate: addDays(cDate, -900), aktaAddress: "Jl. Jend. Sudirman No. 10, Jakarta Pusat",
    address: "Jl. Jend. Sudirman No. 10", city: "Jakarta", pic: "Budi Santoso", phone: "081234567890",
    email: "finance@contohlogistik.co.id", segmentId: "seg-log", termDays: 30, creditLimit: 500_000_000,
    status: "active", createdAt: cDate,
    history: [
      { date: cDate, action: "Dibuat", note: "Input master data customer" },
      { date: addDays(cDate, 1), action: "Disetujui", note: "Credit check OK, termin 30 hari" },
    ],
  };

  // 2. Prospect: pengajuan kebutuhan customer + review
  const deal: Deal = {
    id: "deal-1", no: docNo("PRS", dPengajuan), customerId: customer.id, title: "Armada pickup distribusi + driver",
    estValue: 0, stage: "won", date: dPengajuan, owner: "Andi (Sales)", note: "Contoh alur lengkap",
    items: [
      { id: "pi-1", kind: "unit", unitType: "Commercial car", brand: "Mitsubishi L300", qty: 2, duration: 12, location: "Gudang Cakung, Jakarta Timur", note: "", needDate: start },
      { id: "pi-2", kind: "driver", unitType: "Driver Truck", brand: "", qty: 1, duration: 12, location: "Gudang Cakung, Jakarta Timur", note: "SIM B1 Umum", needDate: start, gender: "male" },
    ],
    reviewNote: "Unit & driver tersedia, lanjut cost structure", reviewedAt: dReview,
    history: [
      { date: dPengajuan, action: "Pengajuan kebutuhan customer" },
      { date: dReview, action: "Confirmed", note: "Unit & driver tersedia, lanjut cost structure" },
      { date: dQuo, action: "Penawaran dikirim" },
      { date: dWon, action: "Won", note: "Penawaran diterima customer" },
    ],
  };

  // 3. Cost structure per item
  const costStructures: CostStructure[] = [
    { id: "cs-1", no: "CST/" + ym(dCost) + "/0001", dealId: deal.id, itemId: "pi-1", kind: "unit", date: dCost, marginPct: 15, note: "", unit: defaultUnitCost("Commercial car", Number(dCost.slice(0, 4))) },
    { id: "cs-2", no: "CST/" + ym(dCost) + "/0002", dealId: deal.id, itemId: "pi-2", kind: "driver", date: dCost, marginPct: 12, note: "", driver: defaultDriverCost(customer.termDays) },
  ];
  const pUnit = costCalc(costStructures[0]).sellPrice;
  const pDriver = costCalc(costStructures[1]).sellPrice;

  // 4. Penawaran (accepted)
  const quotation: Quotation = {
    id: "q-1", no: docNo("QUO", dQuo), dealId: deal.id, customerId: customer.id, date: dQuo, validUntil: addDays(dQuo, 30),
    status: "accepted", note: "Harga belum termasuk PPN 11%",
    items: [
      { id: "qi-1", kind: "unit", unitType: "Commercial car", qty: 2, months: 12, price: pUnit, sourceItemId: "pi-1" },
      { id: "qi-2", kind: "driver", unitType: "Driver Truck", qty: 1, months: 12, price: pDriver, sourceItemId: "pi-2" },
    ],
  };
  deal.estValue = quotation.items.reduce((s, it) => s + it.qty * it.months * it.price, 0);

  // 5. Kontrak
  const contract: Contract = {
    id: "ctr-1", no: docNo("CTR", dKontrak), customerId: customer.id, quotationId: quotation.id, segmentId: customer.segmentId,
    startDate: start, endDate: addDays(addMonths(start, 12), -1), termDays: customer.termDays, status: "active",
    note: "Sewa 12 bulan, tagihan bulanan di awal periode",
    items: [
      { id: "ci-1", kind: "unit", unitType: "Commercial car", qty: 2, price: pUnit },
      { id: "ci-2", kind: "driver", unitType: "Driver Truck", qty: 1, price: pDriver },
    ],
  };

  // 6. Deploy unit & driver
  const units: Unit[] = [
    { id: "unit-1", plate: "B 9101 KJA", type: "Commercial car", brand: "Mitsubishi", model: "L300", year: Number(start.slice(0, 4)), status: "deployed", contractId: contract.id, bookValue: 183_000_000 },
    { id: "unit-2", plate: "B 9102 KJA", type: "Commercial car", brand: "Mitsubishi", model: "L300", year: Number(start.slice(0, 4)), status: "deployed", contractId: contract.id, bookValue: 183_000_000 },
  ];
  const drivers: Driver[] = [
    { id: "drv-1", code: "DRV-001", name: "Ahmad Fauzi", nik: "3174010101900001", licenseType: "B1 Umum", licenseExpiry: addMonths(monthStart, 24), phone: "081230000001", status: "assigned", contractId: contract.id, unitId: "unit-1", monthlyRate: 6_500_000 },
  ];
  const deployments = [
    { id: "dep-1", date: start, contractId: contract.id, unitId: "unit-1", type: "deploy" as const, note: "Serah terima unit", itemId: "ci-1", area: "Gudang Cakung, Jakarta Timur" },
    { id: "dep-2", date: start, contractId: contract.id, unitId: "unit-2", type: "deploy" as const, note: "Serah terima unit", itemId: "ci-1", area: "Gudang Cakung, Jakarta Timur" },
    { id: "dep-3", date: start, contractId: contract.id, unitId: "unit-1", driverId: "drv-1", type: "deploy" as const, note: "Penempatan driver", itemId: "ci-2", area: "Gudang Cakung, Jakarta Timur" },
  ];

  // Vendor penyedia jasa mobilisasi (registrasi online, sudah diverifikasi)
  const vDate = addDays(cDate, -20);
  const vendor: Vendor = {
    id: "ven-1", code: "VEN-0001", name: "PT Contoh Ekspedisi Mandiri", category: "service", npwp: "02.345.678.9-013.000",
    address: "Jl. Raya Bekasi KM 21", city: "Jakarta", pic: "Rudi Hartanto", phone: "081298765432", email: "vendor@contoh.co.id",
    bankAccount: "BCA 1234567890 a.n. PT Contoh Ekspedisi Mandiri", status: "active", createdAt: vDate,
    history: [
      { date: vDate, action: "Registrasi online", note: "Registrasi melalui portal vendor" },
      { date: addDays(vDate, 2), action: "Disetujui", note: "Dokumen legalitas lengkap" },
    ],
  };

  // 7. Other cost ditagihkan
  const otherCosts: OtherCost[] = [
    { id: "oc-1", no: docNo("OC", start), contractId: contract.id, vendorId: vendor.id, date: start, category: "Mobilisasi Unit", description: "Pengiriman 2 unit ke gudang customer", amount: 1_500_000, billable: true, invoiceId: "inv-1" },
  ];

  // 8. Invoice periode pertama
  const invoice: Invoice = {
    id: "inv-1", no: docNo("INV", start), customerId: customer.id, contractId: contract.id, segmentId: customer.segmentId,
    date: start, dueDate: addDays(start, contract.termDays), period: start.slice(0, 7), taxPct: 11, status: "posted",
    note: "Tagihan sewa periode pertama", writeOff: 0,
    lines: [
      ...contract.items.map((it) => ({ id: `il-${it.id}`, description: itemLabel(it), qty: it.qty, price: it.price, source: it.kind === "driver" ? ("driver" as const) : ("rental" as const) })),
      { id: "il-oc-1", description: `Mobilisasi Unit (${otherCosts[0].no})`, qty: 1, price: 1_500_000, source: "other" as const, refId: "oc-1" },
    ],
  };

  // 9. Retur / credit note: 1 unit breakdown 2 hari
  const returAmount = Math.round((pUnit * 2) / 30 * 1.11);
  const dRetur = addDays(start, 10);
  const returs: Retur[] = [
    { id: "ret-1", no: docNo("RET", dRetur), invoiceId: invoice.id, customerId: customer.id, date: dRetur, amount: returAmount, reason: "Unit B 9102 KJA breakdown 2 hari - potongan tagihan", status: "approved" },
  ];

  // 10. Pembayaran pelunasan (total invoice - retur) & clearing
  const payAmount = invoiceTotal(invoice) - returAmount;
  const dPay = addDays(start, 25);
  const payments: Payment[] = [
    { id: "pay-1", no: docNo("RCV", dPay), customerId: customer.id, date: dPay, amount: payAmount, method: "transfer", bankRef: `TRF${dPay.replace(/-/g, "")}001`, allocations: [{ invoiceId: invoice.id, amount: payAmount }], note: "Pelunasan invoice periode pertama" },
  ];
  invoice.clearedAt = addDays(dPay, 1);
  invoice.clearingNo = docNo("CLR", invoice.clearedAt);

  return {
    segments: SEGMENTS,
    customers: [customer],
    vendors: [vendor],
    deals: [deal],
    quotations: [quotation],
    costStructures,
    contracts: [contract],
    units,
    drivers,
    deployments,
    otherCosts,
    invoices: [invoice],
    returs,
    payments,
    eclPostings: [],
  };
}
