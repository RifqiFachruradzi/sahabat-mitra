export type ID = string;

export interface Segment {
  id: ID;
  code: string;
  name: string;
  description: string;
  color: string;
}

export type CustomerStatus = "pending" | "active" | "rejected" | "blocked";

export interface HistoryEntry {
  date: string;
  action: string;
  note?: string;
}

export interface Customer {
  id: ID;
  code: string;
  name: string;
  npwp: string;
  address: string;
  city: string;
  pic: string;
  phone: string;
  email: string;
  segmentId: ID;
  /** Termin pembayaran / jatuh tempo (hari) */
  termDays: number;
  creditLimit: number;
  status: CustomerStatus;
  statusReason?: string;
  createdAt: string;
  history: HistoryEntry[];
}

export type DealStage = "lead" | "qualified" | "negotiation" | "won" | "lost";

export interface Deal {
  id: ID;
  no: string;
  customerId: ID;
  title: string;
  estValue: number;
  stage: DealStage;
  date: string;
  owner: string;
  note: string;
}

export interface QuotationItem {
  id: ID;
  unitType: string;
  qty: number;
  months: number;
  /** Harga per unit per bulan */
  price: number;
  withDriver: boolean;
}

export type QuotationStatus = "draft" | "sent" | "accepted" | "rejected";

export interface Quotation {
  id: ID;
  no: string;
  dealId?: ID;
  customerId: ID;
  date: string;
  validUntil: string;
  items: QuotationItem[];
  status: QuotationStatus;
  note: string;
}

export type CostCategory =
  | "depresiasi"
  | "driver"
  | "maintenance"
  | "asuransi"
  | "pajak"
  | "overhead"
  | "lainnya";

export interface CostLine {
  id: ID;
  category: CostCategory;
  name: string;
  /** Biaya per unit per bulan */
  amount: number;
  /** Opsional: % per tahun dari total harga perolehan (mis. asuransi 2,5%). Jika diisi, amount dihitung otomatis */
  pct?: number;
}

export type PriceBasis = "OTR" | "OFF";

/** Harga perolehan kendaraan untuk menghitung depresiasi */
export interface Acquisition {
  /** Off The Road = tanpa surat-surat; On The Road = termasuk BBN, STNK, BPKB, plat */
  basis: PriceBasis;
  /** Harga kendaraan sebelum pajak (per unit) */
  price: number;
  discountPct: number;
  ppnbmPct: number;
  ppnPct: number;
  /** PPN masuk harga perolehan (tidak dikreditkan sebagai PPN masukan) */
  ppnCapitalized: boolean;
  /** Biaya surat-surat kendaraan (BBN-KB, STNK, BPKB, plat) — hanya jika OTR */
  docFee: number;
  /** Umur / masa manfaat (bulan) */
  usefulLifeMonths: number;
  /** Nilai residu (% dari harga perolehan) */
  residualPct: number;
}

export interface CostStructure {
  id: ID;
  no: string;
  quotationId: ID;
  quotationItemId: ID;
  date: string;
  lines: CostLine[];
  marginPct: number;
  note: string;
  acquisition?: Acquisition;
}

export interface ContractItem {
  id: ID;
  unitType: string;
  qty: number;
  price: number;
  withDriver: boolean;
}

export type ContractStatus = "draft" | "active" | "ended" | "terminated";

export interface Contract {
  id: ID;
  no: string;
  customerId: ID;
  quotationId?: ID;
  segmentId: ID;
  startDate: string;
  endDate: string;
  termDays: number;
  items: ContractItem[];
  status: ContractStatus;
  note: string;
}

export type UnitStatus = "available" | "deployed" | "maintenance";

export interface Unit {
  id: ID;
  plate: string;
  type: string;
  brand: string;
  model: string;
  year: number;
  status: UnitStatus;
  contractId?: ID;
  bookValue: number;
}

export type DriverStatus = "available" | "assigned" | "inactive";

export interface Driver {
  id: ID;
  code: string;
  name: string;
  nik: string;
  licenseType: string;
  licenseExpiry: string;
  phone: string;
  status: DriverStatus;
  contractId?: ID;
  unitId?: ID;
  monthlyRate: number;
}

export interface Deployment {
  id: ID;
  date: string;
  contractId: ID;
  unitId?: ID;
  driverId?: ID;
  type: "deploy" | "withdraw";
  note: string;
}

export interface OtherCost {
  id: ID;
  no: string;
  contractId: ID;
  date: string;
  category: string;
  description: string;
  amount: number;
  billable: boolean;
  invoiceId?: ID;
}

export interface InvoiceLine {
  id: ID;
  description: string;
  qty: number;
  price: number;
  source: "rental" | "driver" | "other" | "manual";
  refId?: ID;
}

export type InvoiceStatus = "draft" | "posted" | "cancelled";

export interface Invoice {
  id: ID;
  no: string;
  customerId: ID;
  contractId?: ID;
  segmentId: ID;
  date: string;
  dueDate: string;
  period: string;
  lines: InvoiceLine[];
  taxPct: number;
  status: InvoiceStatus;
  note: string;
  writeOff: number;
  clearedAt?: string;
  clearingNo?: string;
}

export interface Retur {
  id: ID;
  no: string;
  invoiceId: ID;
  customerId: ID;
  date: string;
  /** Nilai retur termasuk PPN */
  amount: number;
  reason: string;
  status: "draft" | "approved";
}

export interface Allocation {
  invoiceId: ID;
  amount: number;
}

export interface Payment {
  id: ID;
  no: string;
  customerId: ID;
  date: string;
  amount: number;
  method: "transfer" | "giro" | "cash";
  bankRef: string;
  allocations: Allocation[];
  note: string;
}

export type BucketKey =
  | "current"
  | "d1_30"
  | "d31_60"
  | "d61_90"
  | "d91_180"
  | "d181_365"
  | "d365";

export interface EclSettings {
  rates: Record<BucketKey, number>;
  /** Penyesuaian forward-looking (persentase, mis. 10 = +10%) */
  forwardLooking: number;
  /** Override individual per customer (credit-impaired), persentase */
  individual: Record<ID, number>;
}

export interface EclPosting {
  id: ID;
  no: string;
  date: string;
  required: number;
  previous: number;
  adjustment: number;
}

export interface Settings {
  companyName: string;
  taxPct: number;
}

export interface DataState {
  segments: Segment[];
  customers: Customer[];
  deals: Deal[];
  quotations: Quotation[];
  costStructures: CostStructure[];
  contracts: Contract[];
  units: Unit[];
  drivers: Driver[];
  deployments: Deployment[];
  otherCosts: OtherCost[];
  invoices: Invoice[];
  returs: Retur[];
  payments: Payment[];
  eclPostings: EclPosting[];
}

export type CollectionKey = keyof DataState;
