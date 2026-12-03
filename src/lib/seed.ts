import type {
  Contract,
  CostStructure,
  Customer,
  DataState,
  Deal,
  Deployment,
  Driver,
  Invoice,
  OtherCost,
  Payment,
  Quotation,
  Retur,
  Segment,
  Unit,
} from "./types";
import { addDays, addMonths, nextNo, todayISO } from "./format";
import { invoiceTotal, syncCostLines } from "./ar";
import { defaultAcquisition } from "./vehicle";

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

  // ---- Sales pipeline: deals, quotations, cost structures, contracts
  const deals: Deal[] = [];
  const quotations: Quotation[] = [];
  const costStructures: CostStructure[] = [];
  const contracts: Contract[] = [];
  const deployments: Deployment[] = [];

  const contractDefs: { cus: number; start: number; months: number; items: [number, number, number, boolean][] }[] = [
    // cus index, start offset months, duration, items [unitTypeIdx, qty, price, withDriver]
    { cus: 0, start: -14, months: 36, items: [[1, 4, 14_500_000, true], [0, 2, 8_200_000, false]] },
    { cus: 1, start: -12, months: 24, items: [[2, 5, 19_800_000, true]] },
    { cus: 2, start: -10, months: 24, items: [[5, 2, 18_500_000, true], [0, 1, 8_000_000, false]] },
    { cus: 3, start: -9, months: 36, items: [[4, 2, 24_000_000, true], [3, 2, 15_500_000, true]] },
    { cus: 4, start: -8, months: 24, items: [[1, 3, 14_000_000, false]] },
    { cus: 5, start: -5, months: 12, items: [[0, 3, 8_500_000, false]] },
    { cus: 6, start: -15, months: 24, items: [[2, 3, 21_000_000, false]] },
  ];

  const ut = (i: number) => unitTypes[i].type;
  let unitCursor = 0;
  let drvCursor = 0;
  contractDefs.forEach((cd, ci) => {
    const c = customers[cd.cus];
    const start = addMonths(monthStart, cd.start);
    const dealDate = addDays(start, -45);
    const deal: Deal = {
      id: id("deal-"),
      no: nextNo("DEAL", deals, dealDate),
      customerId: c.id,
      title: `Sewa armada ${cd.items.map((x) => ut(x[0])).join(" & ")}`,
      estValue: cd.items.reduce((s, x) => s + x[1] * x[2], 0) * cd.months,
      stage: "won",
      date: dealDate,
      owner: ["Andi (Sales)", "Bella (Sales)", "Chandra (KAM)"][ci % 3],
      note: "Deal disepakati, lanjut penawaran resmi",
    };
    deals.push(deal);
    const qDate = addDays(start, -30);
    const q: Quotation = {
      id: id("q-"),
      no: nextNo("QUO", quotations, qDate),
      dealId: deal.id,
      customerId: c.id,
      date: qDate,
      validUntil: addDays(qDate, 30),
      status: "accepted",
      note: "Harga belum termasuk PPN 11%",
      items: cd.items.map(([t, qty, price, wd]) => ({ id: id("qi-"), unitType: ut(t), qty, months: cd.months, price, withDriver: wd })),
    };
    quotations.push(q);
    q.items.forEach((it) => {
      const drv = it.withDriver ? 7_200_000 : 0;
      costStructures.push(
        syncCostLines({
          id: id("cs-"),
          no: nextNo("CST", costStructures, qDate),
          quotationId: q.id,
          quotationItemId: it.id,
          date: qDate,
          marginPct: 15,
          note: "",
          acquisition: defaultAcquisition(it.unitType),
          lines: [
            { id: id("cl-"), category: "depresiasi", name: "Depresiasi unit", amount: 0 },
            ...(drv ? [{ id: id("cl-"), category: "driver" as const, name: "Gaji & tunjangan driver", amount: drv }] : []),
            { id: id("cl-"), category: "maintenance", name: "Servis berkala & ban", amount: 650_000 },
            { id: id("cl-"), category: "asuransi", name: "Asuransi all risk", amount: 0, pct: 2.5 },
            { id: id("cl-"), category: "pajak", name: "Pajak STNK & KIR", amount: 250_000 },
            { id: id("cl-"), category: "overhead", name: "Overhead & GPS tracking", amount: 350_000 },
          ],
        }),
      );
    });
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
      items: cd.items.map(([t, qty, price, wd]) => ({ id: id("ci-"), unitType: ut(t), qty, price, withDriver: wd })),
    };
    contracts.push(k);
    // deploy units & drivers
    k.items.forEach((it) => {
      for (let j = 0; j < it.qty; j++) {
        const u = units.find((x, xi) => xi >= unitCursor && x.type === it.unitType && x.status === "available") ||
          units.find((x) => x.type === it.unitType && x.status === "available");
        if (!u) continue;
        u.status = "deployed";
        u.contractId = k.id;
        let drvId: string | undefined;
        if (it.withDriver) {
          const d = drivers[drvCursor];
          if (d && d.status === "available") {
            d.status = "assigned";
            d.contractId = k.id;
            d.unitId = u.id;
            drvId = d.id;
            drvCursor++;
          }
        }
        deployments.push({ id: id("dep-"), date: start, contractId: k.id, unitId: u.id, driverId: drvId, type: "deploy", note: "Serah terima unit" });
      }
    });
    unitCursor++;
  });
  units[units.length - 1].status = "maintenance";

  // Open pipeline
  const pipe: [number, string, number, Deal["stage"]][] = [
    [7, "Sewa 6 Box Truck distribusi Jabodetabek", 2_100_000_000, "negotiation"],
    [9, "Pool kendaraan direksi 4 unit", 1_400_000_000, "qualified"],
    [2, "Penambahan 3 Minibus antar jemput karyawan", 1_300_000_000, "negotiation"],
    [5, "Ekspansi armada Jatim 5 Pickup", 960_000_000, "lead"],
    [8, "Armada pickup 10 unit", 1_000_000_000, "lost"],
  ];
  pipe.forEach(([ci, title, val, stage], i) => {
    const date = addDays(today, -20 + i * 3);
    const d: Deal = { id: id("deal-"), no: nextNo("DEAL", deals, date), customerId: customers[ci].id, title, estValue: val, stage, date, owner: ["Andi (Sales)", "Bella (Sales)", "Chandra (KAM)"][i % 3], note: "" };
    deals.push(d);
    if (stage === "negotiation") {
      const qd = addDays(date, 2);
      quotations.push({
        id: id("q-"),
        no: nextNo("QUO", quotations, qd),
        dealId: d.id,
        customerId: d.customerId,
        date: qd,
        validUntil: addDays(qd, 30),
        status: "sent",
        note: "Harga belum termasuk PPN 11%",
        items: [{ id: id("qi-"), unitType: i === 0 ? "Box Truck" : "Minibus", qty: i === 0 ? 6 : 3, months: 24, price: i === 0 ? 14_800_000 : 18_900_000, withDriver: true }],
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
          ...k.items.map((it) => ({ id: id("il-"), description: `Sewa ${it.unitType}${it.withDriver ? " + driver" : ""}`, qty: it.qty, price: it.price, source: "rental" as const })),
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
