"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, ClipboardList, FileSignature, FileText, LayoutDashboard, ReceiptText, Wallet } from "lucide-react";
import { Button, Card, DataTable, KV, Modal, PageHeader, Stat } from "@/components/ui";
import { DealDetail, STAGE_TEXT } from "@/components/DealDetail";
import { itemsSummary } from "@/lib/kinds";
import type { Deal } from "@/lib/types";
import { StatusBadge } from "@/components/status";
import { LegalDocs } from "@/components/LegalDocs";
import { AccountStatus, MissingEntity } from "@/components/AccountStatus";
import { useInvoiceViews, useStore } from "@/lib/store";
import { useMyCustomer } from "@/lib/portal";
import { useCurrentUser } from "@/lib/auth";
import { useStaggerIn } from "@/lib/anim";
import { fmtCompact, fmtDate, fmtIDR } from "@/lib/format";

export default function PortalHome() {
  const ref = useStaggerIn<HTMLDivElement>();
  const user = useCurrentUser();
  const me = useMyCustomer();
  const { deals, quotations, contracts } = useStore();
  const allViews = useInvoiceViews();
  const [openList, setOpenList] = useState(false);
  const [detail, setDetail] = useState<Deal | null>(null);
  const views = useMemo(() => allViews.filter((v) => v.customerId === me?.id && v.status === "posted"), [allViews, me]);

  if (!me) return <MissingEntity what="pelanggan" />;
  const myDeals = deals.filter((d) => d.customerId === me.id);
  const openDeals = myDeals.filter((d) => ["submitted", "confirmed", "quoted"].includes(d.stage));
  const waitingQuote = quotations.filter((q) => q.customerId === me.id && q.status === "sent");
  const activeContracts = contracts.filter((k) => k.customerId === me.id && k.status === "active");
  const outstanding = views.reduce((s, v) => s + v.outstanding, 0);
  const overdue = views.filter((v) => v.displayStatus === "overdue");

  return (
    <div ref={ref}>
      <PageHeader icon={LayoutDashboard} title={`Selamat datang, ${user?.name ?? ""}`} description={`${me.code} · ${me.name}`}
        actions={me.status === "active" && <Link href="/portal/pengajuan"><Button icon={ClipboardList}>Ajukan Kebutuhan</Button></Link>} />
      <AccountStatus status={me.status} reason={me.statusReason} />
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={ClipboardList} label="Pengajuan Berjalan" value={openDeals.length} format={(n) => `${Math.round(n)}`} tone="amber" hint={`${myDeals.length} pengajuan total · klik untuk detail`} onClick={() => { setDetail(openDeals.length === 1 ? openDeals[0] : null); setOpenList(true); }} />
        <Stat icon={FileText} label="Penawaran Menunggu" value={waitingQuote.length} format={(n) => `${Math.round(n)}`} tone="violet" hint={waitingQuote.length ? <Link className="text-brand-700 hover:underline" href="/portal/penawaran">Tinjau penawaran</Link> : "Tidak ada"} />
        <Stat icon={FileSignature} label="Kontrak Aktif" value={activeContracts.length} format={(n) => `${Math.round(n)}`} tone="sky" />
        <Stat icon={Wallet} label="Sisa Tagihan" value={outstanding} format={fmtCompact} tone={overdue.length ? "rose" : "emerald"} hint={overdue.length ? `${overdue.length} invoice lewat jatuh tempo` : "Tidak ada tunggakan"} />
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <DataTable rows={[...views].reverse()} pageSize={5} empty="Belum ada invoice"
            toolbar={<Link href="/portal/tagihan" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">Semua tagihan <ArrowRight className="h-3.5 w-3.5" /></Link>}
            columns={[
              { key: "no", header: "Invoice", render: (v) => <div><div className="font-mono text-xs font-semibold">{v.no}</div><div className="text-xs text-slate-500">{fmtDate(v.date)}</div></div> },
              { key: "due", header: "Jatuh Tempo", render: (v) => fmtDate(v.dueDate) },
              { key: "t", header: "Total", align: "right", render: (v) => fmtIDR(v.total) },
              { key: "o", header: "Sisa", align: "right", render: (v) => fmtIDR(v.outstanding) },
              { key: "s", header: "Status", render: (v) => <StatusBadge status={v.displayStatus} /> },
            ]} />
        </div>
        <Card title="Profil Perusahaan" actions={<ReceiptText className="h-4 w-4 text-slate-400" />}>
          <div className="grid grid-cols-2 gap-4">
            <KV label="Kode">{me.code}</KV>
            <KV label="Status"><StatusBadge status={me.status} /></KV>
            <KV label="PIC">{me.pic}</KV>
            <KV label="Telepon">{me.phone || "-"}</KV>
            <KV label="Email">{me.email || "-"}</KV>
            <KV label="NPWP">{me.npwp || "-"}</KV>
            <KV label="Termin Pembayaran">{me.termDays} hari</KV>
            <KV label="Kota">{me.city || "-"}</KV>
          </div>
        </Card>
      </div>
      <div className="mt-5"><LegalDocs c={me} /></div>

      <Modal open={openList} onClose={() => { setOpenList(false); setDetail(null); }} size="lg"
        title={detail ? `Pengajuan ${detail.no}` : `Pengajuan Berjalan (${openDeals.length})`}
        footer={<>
          {detail && openDeals.length > 1 && <Button variant="secondary" icon={ArrowLeft} onClick={() => setDetail(null)}>Kembali ke daftar</Button>}
          <Link href="/portal/pengajuan"><Button variant={detail ? "secondary" : "primary"} icon={ArrowRight}>Kelola di Pengajuan</Button></Link>
        </>}>
        {detail ? <DealDetail deal={detail} /> : openDeals.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500">Tidak ada pengajuan yang sedang berjalan</div>
        ) : (
          <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
            {[...openDeals].reverse().map((d) => {
              const need = d.items.map((it) => it.needDate).filter(Boolean).sort()[0];
              return (
                <button key={d.id} onClick={() => setDetail(d)} className="flex w-full items-center gap-4 px-4 py-3 text-left hover:bg-slate-50">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2"><span className="font-mono text-xs font-semibold">{d.no}</span><span className="text-xs text-slate-400">{fmtDate(d.date)}</span></div>
                    <div className="mt-0.5 truncate text-sm font-medium text-slate-800">{itemsSummary(d.items)}</div>
                    <div className="text-xs text-slate-500">{STAGE_TEXT[d.stage]}{need ? ` · Dibutuhkan mulai ${fmtDate(need)}` : ""}</div>
                  </div>
                  <StatusBadge status={d.stage} />
                  <ArrowRight className="h-4 w-4 shrink-0 text-slate-300" />
                </button>
              );
            })}
          </div>
        )}
      </Modal>
    </div>
  );
}
