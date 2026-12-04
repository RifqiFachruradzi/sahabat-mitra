"use client";
import { useMemo, useState } from "react";
import { ReceiptText } from "lucide-react";
import { Card, DataTable, KV, Modal, PageHeader, Tabs } from "@/components/ui";
import { StatusBadge } from "@/components/status";
import { MissingEntity } from "@/components/AccountStatus";
import { useInvoiceViews, useStore } from "@/lib/store";
import { useMyCustomer } from "@/lib/portal";
import { contractMonthly } from "@/lib/ar";
import { durationUnit, itemLabel } from "@/lib/kinds";
import { useStaggerIn } from "@/lib/anim";
import type { InvoiceView } from "@/lib/ar";
import { fmtDate, fmtIDR, fmtPeriod } from "@/lib/format";

export default function PortalTagihan() {
  const [tab, setTab] = useState<"invoice" | "kontrak" | "bayar">("invoice");
  const ref = useStaggerIn<HTMLDivElement>([tab]);
  const me = useMyCustomer();
  const { contracts, payments, invoices } = useStore();
  const allViews = useInvoiceViews();
  const views = useMemo(() => allViews.filter((v) => v.customerId === me?.id && v.status === "posted").reverse(), [allViews, me]);
  const [view, setView] = useState<InvoiceView | null>(null);
  if (!me) return <MissingEntity what="pelanggan" />;
  const myContracts = contracts.filter((k) => k.customerId === me.id && k.status !== "draft").reverse();
  const myPayments = payments.filter((p) => p.customerId === me.id).reverse();
  const out = views.reduce((s, v) => s + v.outstanding, 0);

  return (
    <div ref={ref}>
      <PageHeader icon={ReceiptText} title="Kontrak & Tagihan" description={`Sisa tagihan saat ini ${fmtIDR(out)}`} />
      <div data-anim className="mb-4">
        <Tabs value={tab} onChange={setTab} tabs={[
          { value: "invoice", label: "Invoice", count: views.length },
          { value: "kontrak", label: "Kontrak", count: myContracts.length },
          { value: "bayar", label: "Riwayat Pembayaran", count: myPayments.length },
        ]} />
      </div>
      {tab === "invoice" && (
        <DataTable rows={views} search={(v) => v.no} empty="Belum ada invoice" onRowClick={setView} showFooter
          columns={[
            { key: "no", header: "No. Invoice", render: (v) => <div><div className="font-mono text-xs font-semibold">{v.no}</div><div className="text-xs text-slate-500">Periode {fmtPeriod(v.period)}</div></div> },
            { key: "d", header: "Tanggal", render: (v) => fmtDate(v.date) },
            { key: "due", header: "Jatuh Tempo", render: (v) => <span className={v.daysOverdue > 0 && v.outstanding > 0 ? "font-medium text-rose-600" : ""}>{fmtDate(v.dueDate)}</span> },
            { key: "t", header: "Total", align: "right", render: (v) => fmtIDR(v.total), footer: fmtIDR(views.reduce((s, v) => s + v.total, 0)) },
            { key: "p", header: "Dibayar + Retur", align: "right", render: (v) => fmtIDR(v.paid + v.returned) },
            { key: "o", header: "Sisa", align: "right", render: (v) => fmtIDR(v.outstanding), footer: fmtIDR(out) },
            { key: "s", header: "Status", render: (v) => <StatusBadge status={v.displayStatus} /> },
          ]} />
      )}
      {tab === "kontrak" && (
        <DataTable rows={myContracts} empty="Belum ada kontrak"
          columns={[
            { key: "no", header: "No. Kontrak", render: (k) => <span className="font-mono text-xs font-semibold">{k.no}</span> },
            { key: "p", header: "Periode", render: (k) => `${fmtDate(k.startDate)} - ${fmtDate(k.endDate)}` },
            { key: "i", header: "Isi Kontrak", render: (k) => <div className="text-xs">{k.items.map((it) => <div key={it.id}>{it.qty}× {itemLabel(it)}{it.kind === "daily" ? ` (${it.days ?? 0} ${durationUnit("daily")})` : ""}</div>)}</div> },
            { key: "m", header: "Tagihan / Bulan", align: "right", render: (k) => fmtIDR(contractMonthly(k)) },
            { key: "t", header: "Termin", align: "right", render: (k) => `${k.termDays} hari` },
            { key: "s", header: "Status", render: (k) => <StatusBadge status={k.status} /> },
          ]} />
      )}
      {tab === "bayar" && (
        <DataTable rows={myPayments} empty="Belum ada pembayaran"
          columns={[
            { key: "no", header: "No. Penerimaan", render: (p) => <span className="font-mono text-xs font-semibold">{p.no}</span> },
            { key: "d", header: "Tanggal", render: (p) => fmtDate(p.date) },
            { key: "m", header: "Metode", render: (p) => <span className="capitalize">{p.method}</span> },
            { key: "i", header: "Untuk Invoice", render: (p) => <span className="text-xs">{p.allocations.map((a) => invoices.find((i) => i.id === a.invoiceId)?.no).filter(Boolean).join(", ") || "-"}</span> },
            { key: "a", header: "Jumlah", align: "right", render: (p) => fmtIDR(p.amount) },
          ]} />
      )}

      <Modal open={!!view} onClose={() => setView(null)} size="lg" title={`Invoice ${view?.no ?? ""}`}>
        {view && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <KV label="Tanggal">{fmtDate(view.date)}</KV>
              <KV label="Jatuh Tempo">{fmtDate(view.dueDate)}</KV>
              <KV label="Periode">{fmtPeriod(view.period)}</KV>
              <KV label="Status"><StatusBadge status={view.displayStatus} /></KV>
            </div>
            <Card bodyClass="p-0">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="p-2 text-left">Uraian</th><th className="p-2 text-right">Qty</th><th className="p-2 text-right">Harga</th><th className="p-2 text-right">Jumlah</th></tr></thead>
                <tbody>{view.lines.map((l) => (
                  <tr key={l.id} className="border-t border-slate-100"><td className="p-2">{l.description}</td><td className="p-2 text-right">{l.qty}</td><td className="p-2 text-right tabular-nums">{fmtIDR(l.price)}</td><td className="p-2 text-right tabular-nums">{fmtIDR(l.qty * l.price)}</td></tr>
                ))}</tbody>
              </table>
            </Card>
            <div className="ml-auto max-w-xs space-y-1 text-sm">
              {[["Subtotal", view.subtotal], [`PPN ${view.taxPct}%`, view.tax], ["Total", view.total], ["Retur / Credit Note", -view.returned], ["Dibayar", -view.paid], ["Sisa Tagihan", view.outstanding]].map(([l, v], i) => (
                <div key={i} className={i === 2 || i === 5 ? "flex justify-between border-t border-slate-200 pt-1 font-semibold" : "flex justify-between text-slate-600"}><span>{l}</span><span className="tabular-nums">{fmtIDR(v as number)}</span></div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
