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
      { href: "/deal", label: "Deal Customer", icon: Handshake },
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
      { href: "/segment", label: "Segmen / Bisnis Area", icon: Layers },
      { href: "/unit", label: "Unit", icon: CarFront },
      { href: "/driver", label: "Driver", icon: UserRound },
      { href: "/pengaturan", label: "Pengaturan", icon: Settings },
    ],
  },
];
export const BRAND_ICON = Scale;
