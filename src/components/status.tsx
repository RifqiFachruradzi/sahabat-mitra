import { Badge, type Tone } from "./ui";

const MAP: Record<string, [string, Tone]> = {
  // customer
  pending: ["Menunggu Approval", "amber"],
  active: ["Aktif", "emerald"],
  rejected: ["Ditolak", "rose"],
  blocked: ["Diblokir", "slate"],
  // prospect
  submitted: ["Pengajuan", "amber"],
  confirmed: ["Confirmed", "sky"],
  quoted: ["Penawaran", "violet"],
  won: ["Won / Deal", "emerald"],
  lost: ["Lost", "rose"],
  // quotation
  draft: ["Draft", "slate"],
  sent: ["Terkirim", "sky"],
  accepted: ["Diterima", "emerald"],
  // contract
  ended: ["Selesai", "slate"],
  terminated: ["Terminasi", "rose"],
  // unit/driver
  available: ["Tersedia", "emerald"],
  deployed: ["Deployed", "brand"],
  maintenance: ["Maintenance", "amber"],
  assigned: ["Bertugas", "brand"],
  inactive: ["Non-aktif", "slate"],
  // invoice
  posted: ["Posted", "brand"],
  cancelled: ["Batal", "slate"],
  open: ["Open", "sky"],
  partial: ["Sebagian", "violet"],
  overdue: ["Jatuh Tempo", "rose"],
  paid: ["Lunas", "emerald"],
  cleared: ["Cleared", "emerald"],
  approved: ["Disetujui", "emerald"],
};

export function StatusBadge({ status }: { status: string }) {
  const [label, tone] = MAP[status] ?? [status, "slate"];
  return <Badge tone={tone}>{label}</Badge>;
}
