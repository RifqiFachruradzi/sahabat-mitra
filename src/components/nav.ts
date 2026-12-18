import {
  Banknote,
  BarChart3,
  Building2,
  CalendarClock,
  Calculator,
  CarFront,
  FileSignature,
  FileText,
  Handshake,
  LayoutDashboard,
  Layers,
  ReceiptText,
  Scale,
  ShieldAlert,
  Truck,
  Undo2,
  UserRound,
  Wallet,
  CircleCheckBig,
  Settings,
  Store,
  UsersRound,
  ClipboardList,
  Briefcase,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}
export const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: "Ringkasan",
    items: [{ href: "/", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    group: "Sales & Kontrak",
    items: [
      { href: "/prospect", label: "Prospect", icon: Handshake },
      { href: "/penawaran", label: "Penawaran", icon: FileText },
      { href: "/cost-structure", label: "Cost Structure", icon: Calculator },
      { href: "/kontrak", label: "Kontrak", icon: FileSignature },
    ],
  },
  {
    group: "Operasional",
    items: [
      { href: "/deployment", label: "Deploy Unit & Driver", icon: Truck },
      { href: "/other-cost", label: "Other Cost", icon: Wallet },
    ],
  },
  {
    group: "Account Receivable",
    items: [
      { href: "/invoice", label: "Invoice", icon: ReceiptText },
      { href: "/retur", label: "Retur / Credit Note", icon: Undo2 },
      { href: "/pembayaran", label: "Pembayaran", icon: Banknote },
      { href: "/clearing", label: "Pelunasan & Clear AR", icon: CircleCheckBig },
    ],
  },
  {
    group: "Laporan",
    items: [
      { href: "/aging", label: "Aging AR", icon: CalendarClock },
      { href: "/psak71", label: "PSAK 71 - Cadangan", icon: ShieldAlert },
      { href: "/segment-report", label: "Analisa Segmen", icon: BarChart3 },
    ],
  },
  {
    group: "Master Data",
    items: [
      { href: "/customer", label: "Customer", icon: Building2 },
      { href: "/vendor", label: "Vendor", icon: Store },
      { href: "/segment", label: "Segmen / Bisnis Area", icon: Layers },
      { href: "/unit", label: "Unit", icon: CarFront },
      { href: "/driver", label: "Driver", icon: UserRound },
      { href: "/pengguna", label: "Pengguna", icon: UsersRound },
      { href: "/pengaturan", label: "Pengaturan", icon: Settings },
    ],
  },
];
export const BRAND_ICON = Scale;

/** Menu portal pelanggan */
export const PORTAL_NAV: { group: string; items: NavItem[] }[] = [
  { group: "Portal Pelanggan", items: [
    { href: "/portal", label: "Beranda", icon: LayoutDashboard },
    { href: "/portal/pengajuan", label: "Pengajuan Kebutuhan", icon: ClipboardList },
    { href: "/portal/penawaran", label: "Penawaran", icon: FileText },
    { href: "/portal/kontrak", label: "Kontrak", icon: FileSignature },
    { href: "/portal/tagihan", label: "Tagihan", icon: ReceiptText },
  ] },
];

/** Menu portal vendor */
export const VENDOR_NAV: { group: string; items: NavItem[] }[] = [
  { group: "Portal Vendor", items: [
    { href: "/mitra", label: "Beranda & Profil", icon: LayoutDashboard },
    { href: "/mitra/pekerjaan", label: "Pekerjaan & Biaya", icon: Briefcase },
  ] },
];
