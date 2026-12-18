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

/** Metadata lampiran; isi file disimpan terpisah (IndexedDB) */
export interface Attachment {
  id: ID;
  name: string;
  type: string;
  size: number;
  uploadedAt: string;
}

export interface Customer {
  id: ID;
  code: string;
  name: string;
  npwp: string;
  npwpFile?: Attachment;
  /** No. SIUP / NIB */
  siupNo?: string;
  siupFile?: Attachment;
  /** Akta pendirian */
  aktaNo?: string;
  aktaDate?: string;
  aktaFile?: Attachment;
  /** Alamat sesuai akta pendirian */
  aktaAddress?: string;
  /** Alamat domisili / operasional */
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

/** Status prospect: pengajuan customer -> review -> cost structure -> penawaran -> won/lost */
export type DealStage = "submitted" | "confirmed" | "rejected" | "quoted" | "won" | "lost" | "cancelled";

/** Jenis kebutuhan customer */
export type ItemKind = "unit" | "driver" | "daily";

export interface ProspectItem {
  id: ID;
  kind: ItemKind;
  /** Tipe unit (untuk unit & rental harian) */
  unitType: string;
  /** Preferensi merk/model dari customer (opsional) */
  brand: string;
  qty: number;
  /** Durasi: bulan (unit & driver) atau hari (rental harian) */
  duration: number;
  location: string;
  note: string;
  /** Tanggal unit / tenaga kerja dibutuhkan */
  needDate?: string;
  /** Jenis kelamin (khusus Tenaga Kerja Alih Daya) */
  gender?: Gender;
}

export type Gender = "male" | "female" | "any";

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
  /** Kebutuhan yang diajukan customer */
  items: ProspectItem[];
  reviewNote?: string;
  reviewedAt?: string;
  history: HistoryEntry[];
}

export interface QuotationItem {
  id: ID;
  unitType: string;
  qty: number;
  months: number;
  /** Harga per unit per bulan (rental harian: per hari, months = jumlah hari) */
  price: number;
  withDriver?: boolean;
  kind?: ItemKind;
  /** Item kebutuhan prospect sumber harga */
  sourceItemId?: ID;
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

export type PriceBasis = "OTR" | "OFF";
export type WageType = "UMP" | "UMK" | "UMR";

/** Cost structure unit kendaraan (per unit) */
export interface UnitCost {
  unitType: string;
  brand: string;
  model: string;
  year: number;
  /** Off The Road = tanpa surat-surat; On The Road = termasuk BBN, STNK, BPKB, plat */
  basis: PriceBasis;
  /** Harga kendaraan sebelum diskon & pajak */
  price: number;
  discountPct: number;
  ppnbmPct: number;
  ppnPct: number;
  /** PPN masuk harga perolehan (tidak dikreditkan) */
  ppnCapitalized: boolean;
  /** Biaya surat-surat (BBN-KB, STNK, BPKB, plat) — hanya jika OTR */
  docFee: number;
  /** Umur / masa manfaat (bulan) */
  usefulLifeMonths: number;
  /** % nilai sisa dari harga perolehan */
  residualPct: number;
  /** Rate per tahun (%) */
  interestRate: number;
  insuranceRate: number;
  serviceRate: number;
  opexRate: number;
  /** Hari operasional per bulan untuk rental harian */
  workDays: number;
}

/** Cost structure driver (per orang per bulan) */
export interface DriverCost {
  wageType: WageType;
  region: string;
  baseWage: number;
  /** BPJS Ketenagakerjaan & Kesehatan porsi perusahaan (% dari upah) */
  bpjsPct: number;
  attendanceAllowance: number;
  phoneAllowance: number;
  /** Biaya per tahun, diamortisasi bulanan */
  uniformPerYear: number;
  idCardPerYear: number;
  toolPerYear: number;
  overheadPct: number;
  /** Bunga atas term of payment customer (% per tahun) */
  interestTopRate: number;
  topDays: number;
}

export interface CostStructure {
  id: ID;
  no: string;
  dealId: ID;
  itemId: ID;
  kind: ItemKind;
  date: string;
  unit?: UnitCost;
  driver?: DriverCost;
  /** Rate margin (% dari harga jual) */
  marginPct: number;
  note: string;
}

export interface ContractItem {
  id: ID;
  unitType: string;
  qty: number;
  /** Harga per bulan; rental harian: per hari */
  price: number;
  withDriver?: boolean;
  kind?: ItemKind;
  /** Jumlah hari untuk rental harian */
  days?: number;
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
  /** Item kontrak yang dipenuhi penempatan ini */
  itemId?: ID;
  /** Area / lokasi penempatan */
  area?: string;
}

export interface OtherCost {
  id: ID;
  no: string;
  contractId: ID;
  /** Vendor pelaksana / penyedia jasa (opsional) */
  vendorId?: ID;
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

export type VendorCategory = "unit" | "driver" | "service" | "insurance" | "other";

export interface Vendor {
  id: ID;
  code: string;
  name: string;
  category: VendorCategory;
  npwp: string;
  address: string;
  city: string;
  pic: string;
  phone: string;
  email: string;
  bankAccount: string;
  status: CustomerStatus;
  statusReason?: string;
  createdAt: string;
  history: HistoryEntry[];
}

export type UserRole = "admin" | "customer" | "vendor";

export interface AppUser {
  id: ID;
  role: UserRole;
  name: string;
  email: string;
  passwordHash: string;
  customerId?: ID;
  vendorId?: ID;
  createdAt: string;
}

export interface DataState {
  segments: Segment[];
  customers: Customer[];
  vendors: Vendor[];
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
