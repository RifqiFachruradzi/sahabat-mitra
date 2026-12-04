import type {
  Contract,
  CostStructure,
  Customer,
  DataState,
  Deal,
  Deployment,
  Driver,
  Invoice,
  ItemKind,
  OtherCost,
  Payment,
  ProspectItem,
  Quotation,
  Retur,
  Segment,
  Unit,
} from "./types";
import { addDays, addMonths, nextNo, todayISO } from "./format";
import { invoiceTotal } from "./ar";
import { defaultDriverCost, defaultUnitCost } from "./vehicle";
import { itemLabel } from "./kinds";

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

export function buildSeed(): DataState {
  const r = rng(71);
  const today = todayISO();
  const monthStart = today.slice(0, 8) + "01";
  let n = 0;
  const id = (p: string) => `${p}${++n}`;

  const segments: Segment[] = [
    { id: "seg-log", code: "LOG", name: "Logistik & Distribusi", description: "Armada distribusi barang & last-mile", color: "#257de0" },
    { id: "seg-min", code: "MIN", name: "Pertambangan & Energi", description: "Kendaraan operasional site tambang", color: "#f47230" },
    { id: "seg-mfg", code: "MFG", name: "Manufaktur", description: "Kendaraan operasional pabrik & karyawan", color: "#00b894" },
    { id: "seg-fin", code: "FIN", name: "Korporasi & Keuangan", description: "Kendaraan eksekutif & pool kantor", color: "#f2a600" },
    { id: "seg-gov", code: "GOV", name: "Pemerintahan & BUMN", description: "Kontrak instansi pemerintah & BUMN", color: "#ee7fac" },
  ];

  const custDefs: [string, string, string, number, Customer["status"], string?][] = [
    ["PT Nusantara Logistik Prima", "Jakarta", "seg-log", 30, "active"],
    ["PT Bara Energi Kalimantan", "Balikpapan", "seg-min", 45, "active"],
    ["PT Sinar Makmur Manufaktur", "Bekasi", "seg-mfg", 30, "active"],
    ["PT Bank Andalan Sejahtera", "Jakarta", "seg-fin", 14, "active"],
    ["Perum Distribusi Pangan Nasional", "Jakarta", "seg-gov", 60, "active"],
    ["PT Cahaya Retail Indonesia", "Surabaya", "seg-log", 30, "active"],
    ["PT Mineral Timur Raya", "Sorong", "seg-min", 45, "blocked", "Tunggakan > 180 hari, menunggu restrukturisasi"],
    ["PT Garuda Packaging", "Tangerang", "seg-mfg", 30, "pending"],
    ["CV Mitra Dagang Abadi", "Bandung", "seg-log", 14, "rejected", "Dokumen legalitas tidak lengkap & credit check negatif"],
    ["PT Asuransi Jaga Raya", "Jakarta", "seg-fin", 30, "pending"],
  ];
  const customers: Customer[] = custDefs.map(([name, city, seg, term, status, reason], i) => ({
    id: `cus-${i + 1}`,
    code: `CUS-${String(i + 1).padStart(4, "0")}`,
    name,
    npwp: `0${1 + i}.${String(300 + i * 7).padStart(3, "0")}.${String(100 + i * 13).padStart(3, "0")}.${i}-0${(i % 9) + 1}1.000`,
    address: `Jl. ${["Sudirman", "Gatot Subroto", "MH Thamrin", "Ahmad Yani", "Diponegoro", "Pemuda", "Veteran", "Merdeka", "Asia Afrika", "Rasuna Said"][i]} No. ${10 + i * 3}`,
    city,
    pic: ["Budi Santoso", "Rina Wulandari", "Agus Pratama", "Dewi Lestari", "Hendra Wijaya", "Sari Puspita", "Yusuf Hidayat", "Maya Anggraini", "Fajar Nugroho", "Lina Kartika"][i],
    phone: `08${String(1100000000 + i * 7654321).slice(0, 10)}`,
    email: `finance@${name.toLowerCase().replace(/^(pt|cv|perum) /, "").split(" ")[0]}.co.id`,
    segmentId: seg,
    termDays: term,
    creditLimit: [3, 6, 2.5, 1.5, 4, 2, 2, 1.5, 0.5, 1][i] * 1e9,
    status,
    statusReason: reason,
    createdAt: addMonths(monthStart, -16 + i),
    history: [
      { date: addMonths(monthStart, -16 + i), action: "Dibuat", note: "Input master data customer" },
      ...(status === "active" || status === "blocked"
        ? [{ date: addDays(addMonths(monthStart, -16 + i), 2), action: "Disetujui", note: "Credit check OK" }]
        : []),
      ...(status === "rejected" || status === "blocked"
        ? [{ date: addMonths(monthStart, -1), action: status === "rejected" ? "Ditolak" : "Diblokir", note: reason }]
        : []),
    ],
  }));

  const unitTypes = [
    { type: "Pickup", brand: "Mitsubishi", model: "L300", bv: 180e6 },
    { type: "Box Truck", brand: "Isuzu", model: "Elf NMR", bv: 320e6 },
    { type: "Double Cabin 4x4", brand: "Toyota", model: "Hilux", bv: 450e6 },
    { type: "MPV", brand: "Toyota", model: "Innova Zenix", bv: 420e6 },
    { type: "Sedan Eksekutif", brand: "Toyota", model: "Camry", bv: 650e6 },
    { type: "Minibus", brand: "Toyota", model: "Hiace", bv: 520e6 },
  ];
  const unitCounts = [8, 14, 9, 4, 3, 6];
  const unitTypeSeq = unitCounts.flatMap((c, ti) => Array.from({ length: c }, () => ti));
  const units: Unit[] = unitTypeSeq.map((ti, i) => {
    const t = unitTypes[ti];
    return {
      id: `unit-${i + 1}`,
      plate: `B ${1000 + i * 37} ${["KJA", "TRX", "UVW", "PQR", "ZXC", "LMN"][i % 6]}`,
      type: t.type,
      brand: t.brand,
      model: t.model,
      year: 2021 + (i % 5),
      status: "available",
      bookValue: t.bv * (0.7 + r() * 0.3),
    };
  });
  const driverNames = ["Ahmad Fauzi", "Bambang Sutrisno", "Cecep Supriadi", "Dedi Kurniawan", "Eko Saputra", "Firman Syah", "Gilang Ramadhan", "Hasan Basri", "Imam Wahyudi", "Joko Susilo", "Kurnia Adi", "Lukman Hakim", "Mulyadi", "Nanang Kosim", "Opik Taufik", "Purnomo", "Rahmat Hidayat", "Slamet Riyadi", "Taufik Ismail", "Udin Sedunia", "Wawan Setiawan", "Yanto Prasetyo", "Zainal Arifin", "Agung Wibowo", "Budi Hartono", "Dimas Anggara"];
  const drivers: Driver[] = driverNames.map((name, i) => ({
    id: `drv-${i + 1}`,
    code: `DRV-${String(i + 1).padStart(3, "0")}`,
    name,
    nik: `3174${String(10000000 + i * 1234567).slice(0, 8)}0${i % 10}`,
    licenseType: i % 3 === 0 ? "B1 Umum" : "A Umum",
    licenseExpiry: addMonths(monthStart, 3 + i * 2),
    phone: `0812${String(30000000 + i * 456789).slice(0, 8)}`,
    status: i === 25 ? "inactive" : "available",
    monthlyRate: 6_500_000 + (i % 4) * 250_000,
  }));

  // ---- Sales pipeline: prospect, cost structure, quotation, contract
  const deals: Deal[] = [];
  const quotations: Quotation[] = [];
  const costStructures: CostStructure[] = [];
  const contracts: Contract[] = [];
  const deployments: Deployment[] = [];
  const owners = ["Andi (Sales)", "Bella (Sales)", "Chandra (KAM)"];

  type ItemDef = [ItemKind, number, number, number]; // kind, unitTypeIdx (-1 driver), qty, price
  const DRV: ItemDef[1] = -1;
  const ut = (i: number) => (i < 0 ? "Driver" : unitTypes[i].type);
  const contractDefs: { cus: number; start: number; months: number; items: ItemDef[] }[] = [
    { cus: 0, start: -14, months: 36, items: [["unit", 1, 4, 9_000_000], ["driver", DRV, 4, 8_500_000], ["unit", 0, 2, 5_400_000]] },
    { cus: 1, start: -12, months: 24, items: [["unit", 2, 5, 12_500_000], ["driver", DRV, 5, 8_500_000]] },
    { cus: 2, start: -10, months: 24, items: [["unit", 5, 2, 14_500_000], ["driver", DRV, 2, 8_500_000], ["unit", 0, 1, 5_400_000]] },
    { cus: 3, start: -9, months: 36, items: [["unit", 4, 2, 20_000_000], ["unit", 3, 2, 12_000_000], ["driver", DRV, 4, 8_800_000]] },
    { cus: 4, start: -8, months: 24, items: [["unit", 1, 3, 9_000_000]] },
    { cus: 5, start: -5, months: 12, items: [["unit", 0, 3, 5_400_000]] },
    { cus: 6, start: -15, months: 24, items: [["unit", 2, 3, 12_500_000]] },
  ];

  const mkItems = (defs: ItemDef[], months: number, days = 0): ProspectItem[] =>
    defs.map(([kind, t, qty]) => ({
      id: id("pi-"), kind, unitType: ut(t), brand: t >= 0 ? `${unitTypes[t].brand} ${unitTypes[t].model}` : "",
      qty, duration: kind === "daily" ? days : months, location: "Sesuai lokasi customer", note: "",
    }));
  const mkCost = (d: Deal, it: ProspectItem, date: string, termDays: number) => {
    const cs: CostStructure = {
      id: id("cs-"), no: nextNo("CST", costStructures, date), dealId: d.id, itemId: it.id, kind: it.kind, date,
      marginPct: it.kind === "driver" ? 12 : 15, note: "",
      ...(it.kind === "driver" ? { driver: defaultDriverCost(termDays) } : { unit: defaultUnitCost(it.unitType, Number(date.slice(0, 4))) }),
    };
    costStructures.push(cs);
    return cs;
  };
  const prospectValue = (items: ProspectItem[], price: (it: ProspectItem) => number) =>
    items.reduce((s, it) => s + it.qty * it.duration * price(it), 0);

  let unitCursor = 0;
  contractDefs.forEach((cd, ci) => {
    const c = customers[cd.cus];
    const start = addMonths(monthStart, cd.start);
    const dealDate = addDays(start, -45);
    const items = mkItems(cd.items, cd.months);
    const priceOf = (it: ProspectItem) => cd.items[items.indexOf(it)][3];
    const deal: Deal = {
      id: id("deal-"),
      no: nextNo("PRS", deals, dealDate),
      customerId: c.id,
      title: `Kebutuhan armada ${[...new Set(items.filter((x) => x.kind !== "driver").map((x) => x.unitType))].join(" & ")}${items.some((x) => x.kind === "driver") ? " + driver" : ""}`,
      estValue: prospectValue(items, priceOf),
      stage: "won",
      date: dealDate,
      owner: owners[ci % 3],
      note: "",
      items,
      reviewNote: "Kebutuhan sesuai kapasitas armada, lanjut cost structure",
      reviewedAt: addDays(dealDate, 2),
      history: [
        { date: dealDate, action: "Pengajuan kebutuhan customer" },
        { date: addDays(dealDate, 2), action: "Confirmed", note: "Kebutuhan sesuai kapasitas armada" },
        { date: addDays(start, -30), action: "Penawaran dikirim" },
        { date: addDays(start, -20), action: "Won", note: "Penawaran diterima customer" },
      ],
    };
    deals.push(deal);
    const qDate = addDays(start, -30);
    items.forEach((it) => mkCost(deal, it, addDays(dealDate, 5), c.termDays));
    const q: Quotation = {
      id: id("q-"),
      no: nextNo("QUO", quotations, qDate),
      dealId: deal.id,
      customerId: c.id,
      date: qDate,
      validUntil: addDays(qDate, 30),
      status: "accepted",
      note: "Harga belum termasuk PPN 11%",
      items: items.map((it) => ({ id: id("qi-"), kind: it.kind, unitType: it.unitType, qty: it.qty, months: it.duration, price: priceOf(it), sourceItemId: it.id })),
    };
    quotations.push(q);
    const k: Contract = {
      id: `ctr-${ci + 1}`,
      no: nextNo("CTR", contracts, start),
      customerId: c.id,
      quotationId: q.id,
      segmentId: c.segmentId,
      startDate: start,
      endDate: addDays(addMonths(start, cd.months), -1),
      termDays: c.termDays,
      status: "active",
      note: "",
      items: q.items.map((it) => ({ id: id("ci-"), kind: it.kind, unitType: it.unitType, qty: it.qty, price: it.price })),
    };
    contracts.push(k);
    // deploy units, then drivers attached to the deployed units
    const deployedUnits: Unit[] = [];
    k.items.filter((it) => it.kind !== "driver").forEach((it) => {
      for (let j = 0; j < it.qty; j++) {
        const u = units.find((x, xi) => xi >= unitCursor && x.type === it.unitType && x.status === "available") ||
          units.find((x) => x.type === it.unitType && x.status === "available");
        if (!u) continue;
        u.status = "deployed";
        u.contractId = k.id;
        deployedUnits.push(u);
        deployments.push({ id: id("dep-"), date: start, contractId: k.id, unitId: u.id, type: "deploy", note: "Serah terima unit" });
      }
    });
    k.items.filter((it) => it.kind === "driver").forEach((it) => {
      for (let j = 0; j < it.qty; j++) {
        const d = drivers.find((x) => x.status === "available");
        if (!d) continue;
        const u = deployedUnits.find((x) => !drivers.some((y) => y.unitId === x.id));
        d.status = "assigned";
        d.contractId = k.id;
        d.unitId = u?.id;
        deployments.push({ id: id("dep-"), date: start, contractId: k.id, unitId: u?.id, driverId: d.id, type: "deploy", note: "Penempatan driver" });
      }
    });
    unitCursor++;
  });
  units[units.length - 1].status = "maintenance";

  // Open pipeline: pengajuan -> review -> cost structure -> penawaran
  const pipe: { ci: number; title: string; stage: Deal["stage"]; items: ItemDef[]; months: number; days?: number; reason?: string }[] = [
    { ci: 7, title: "Distribusi Jabodetabek 6 Box Truck + driver", stage: "quoted", months: 24, items: [["unit", 1, 6, 9_200_000], ["driver", DRV, 6, 8_600_000]] },
    { ci: 9, title: "Pool kendaraan direksi", stage: "confirmed", months: 36, items: [["unit", 3, 4, 0], ["driver", DRV, 4, 0]] },
    { ci: 2, title: "Antar jemput karyawan & event", stage: "submitted", months: 24, days: 10, items: [["unit", 5, 3, 0], ["driver", DRV, 3, 0], ["daily", 3, 2, 0]] },
    { ci: 5, title: "Ekspansi armada Jawa Timur", stage: "submitted", months: 12, items: [["unit", 0, 5, 0]] },
    { ci: 8, title: "Armada pickup 10 unit", stage: "rejected", months: 12, items: [["unit", 0, 10, 0]], reason: "Customer belum lolos credit check" },
  ];
  pipe.forEach((pd, i) => {
    const date = addDays(today, -20 + i * 3);
    const items = mkItems(pd.items, pd.months, pd.days);
    const est = (it: ProspectItem) => pd.items[items.indexOf(it)][3] || (it.kind === "driver" ? 8_500_000 : it.kind === "daily" ? 600_000 : 10_000_000);
    const d: Deal = {
      id: id("deal-"), no: nextNo("PRS", deals, date), customerId: customers[pd.ci].id, title: pd.title,
      estValue: prospectValue(items, est), stage: pd.stage, date, owner: owners[i % 3], note: "", items,
      history: [{ date, action: "Pengajuan kebutuhan customer" }],
    };
    if (pd.stage !== "submitted") {
      d.reviewedAt = addDays(date, 1);
      d.reviewNote = pd.reason ?? "Kebutuhan dapat dipenuhi";
      d.history.push({ date: d.reviewedAt, action: pd.stage === "rejected" ? "Rejected" : "Confirmed", note: d.reviewNote });
    }
    deals.push(d);
    if (pd.stage === "quoted" || (pd.stage === "confirmed" && i === 1)) {
      // pool direksi: hanya unit yang sudah dibuat cost structure-nya
      const costed = pd.stage === "quoted" ? items : items.filter((x) => x.kind !== "driver");
      costed.forEach((it) => mkCost(d, it, addDays(date, 2), customers[pd.ci].termDays));
    }
    if (pd.stage === "quoted") {
      const qd = addDays(date, 3);
      d.history.push({ date: qd, action: "Penawaran dikirim" });
      quotations.push({
        id: id("q-"), no: nextNo("QUO", quotations, qd), dealId: d.id, customerId: d.customerId, date: qd,
        validUntil: addDays(qd, 30), status: "sent", note: "Harga belum termasuk PPN 11%",
        items: items.map((it) => ({ id: id("qi-"), kind: it.kind, unitType: it.unitType, qty: it.qty, months: it.duration, price: est(it), sourceItemId: it.id })),
      });
    }
  });

  // ---- Invoices, payments, other costs, returns
  const behavior: Record<string, { delay: [number, number]; stopAfter?: number; partial?: boolean }> = {
    "ctr-1": { delay: [-5, 10] },
    "ctr-2": { delay: [10, 50], partial: true },
    "ctr-3": { delay: [0, 15] },
    "ctr-4": { delay: [-3, 3] },
    "ctr-5": { delay: [30, 95] },
    "ctr-6": { delay: [0, 40] },
    "ctr-7": { delay: [5, 30], stopAfter: 6 },
  };
  const invoices: Invoice[] = [];
  const payments: Payment[] = [];
  const otherCosts: OtherCost[] = [];
  const returs: Retur[] = [];
  const otherCats = ["Tol & Parkir", "BBM", "Mobilisasi Unit", "Overtime Driver", "Penggantian Ban"];

  for (const k of contracts) {
    const b = behavior[k.id];
    let idx = 0;
    for (let d = k.startDate; d < monthStart || d === monthStart; d = addMonths(d, 1)) {
      const invDate = d;
      // billable other cost every ~3rd month
      const ocs: OtherCost[] = [];
      if (idx % 3 === 1) {
        const oc: OtherCost = {
          id: id("oc-"),
          no: nextNo("OC", otherCosts, addDays(invDate, -10)),
          contractId: k.id,
          date: addDays(invDate, -10),
          category: otherCats[Math.floor(r() * otherCats.length)],
          description: "Biaya operasional ditagihkan ke customer",
          amount: Math.round((1_500_000 + r() * 4_000_000) / 1000) * 1000,
          billable: true,
        };
        otherCosts.push(oc);
        ocs.push(oc);
      }
      const inv: Invoice = {
        id: id("inv-"),
        no: nextNo("INV", invoices, invDate),
        customerId: k.customerId,
        contractId: k.id,
        segmentId: k.segmentId,
        date: invDate,
        dueDate: addDays(invDate, k.termDays),
        period: invDate.slice(0, 7),
        taxPct: 11,
        status: "posted",
        note: "",
        writeOff: 0,
        lines: [
          ...k.items.map((it) => ({ id: id("il-"), description: itemLabel(it), qty: it.qty, price: it.price, source: it.kind === "driver" ? ("driver" as const) : ("rental" as const) })),
          ...ocs.map((oc) => ({ id: id("il-"), description: `${oc.category} (${oc.no})`, qty: 1, price: oc.amount, source: "other" as const, refId: oc.id })),
        ],
      };
      ocs.forEach((oc) => (oc.invoiceId = inv.id));
      invoices.push(inv);
      let total = invoiceTotal(inv);
      // occasional return / credit note
      if (idx === 2 && (k.id === "ctr-1" || k.id === "ctr-3")) {
        const amt = Math.round(k.items[0].price * 0.25 * 1.11);
        returs.push({ id: id("ret-"), no: nextNo("RET", returs, addDays(invDate, 7)), invoiceId: inv.id, customerId: k.customerId, date: addDays(invDate, 7), amount: amt, reason: "Unit breakdown 7 hari - potongan tagihan", status: "approved" });
        total -= amt;
      }
      const stopped = b.stopAfter !== undefined && idx >= b.stopAfter;
      const delay = Math.round(b.delay[0] + r() * (b.delay[1] - b.delay[0]));
      const payDate = addDays(inv.dueDate, delay);
      if (!stopped && payDate <= today) {
        const amount = b.partial && idx % 4 === 3 ? Math.round(total * 0.6) : total;
        payments.push({
          id: id("pay-"),
          no: nextNo("RCV", payments, payDate),
          customerId: k.customerId,
          date: payDate,
          amount,
          method: k.id === "ctr-5" ? "giro" : "transfer",
          bankRef: `TRF${payDate.replace(/-/g, "")}${String(idx).padStart(3, "0")}`,
          allocations: [{ invoiceId: inv.id, amount }],
          note: "",
        });
        if (amount === total && payDate < addDays(today, -30)) {
          inv.clearedAt = addDays(payDate, 1);
          inv.clearingNo = `CLR/${payDate.slice(0, 7).replace("-", "")}/${inv.no.slice(-4)}`;
        }
      }
      idx++;
    }
  }
  // unbilled other costs this month
  contracts.slice(0, 3).forEach((k) =>
    otherCosts.push({
      id: id("oc-"),
      no: nextNo("OC", otherCosts, addDays(today, -2)),
      contractId: k.id,
      date: addDays(today, -2),
      category: "Tol & Parkir",
      description: "Biaya tol & parkir bulan berjalan",
      amount: 1_250_000,
      billable: true,
    }),
  );

  return {
    segments,
    customers,
    deals,
    quotations,
    costStructures,
    contracts,
    units,
    drivers,
    deployments,
    otherCosts,
    invoices,
    returs,
    payments,
    eclPostings: [],
  };
}
