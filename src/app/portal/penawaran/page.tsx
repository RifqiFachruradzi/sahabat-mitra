"use client";
import { useState } from "react";
import { Check, Eye, FileText, X } from "lucide-react";
import { Button, DataTable, IconButton, KV, Modal, PageHeader, toast, useConfirm } from "@/components/ui";
import { StatusBadge } from "@/components/status";
import { MissingEntity } from "@/components/AccountStatus";
import { useStore } from "@/lib/store";
import { useMyCustomer } from "@/lib/portal";
import { durationUnit, itemLabel } from "@/lib/kinds";
import { useStaggerIn } from "@/lib/anim";
import type { Quotation } from "@/lib/types";
import { fmtDate, fmtIDR, todayISO } from "@/lib/format";

const qTotal = (q: Quotation) => q.items.reduce((s, i) => s + i.qty * i.price * i.months, 0);

export default function PortalPenawaran() {
  const ref = useStaggerIn<HTMLDivElement>();
  const me = useMyCustomer();
  const { quotations, deals, settings, patch } = useStore();
  const [view, setView] = useState<Quotation | null>(null);
  const { ask, node } = useConfirm();
  if (!me) return <MissingEntity what="pelanggan" />;
  const mine = quotations.filter((q) => q.customerId === me.id && q.status !== "draft").reverse();

  const decide = async (q: Quotation, accept: boolean) => {
    const res = await ask(accept ? "Terima penawaran" : "Tolak penawaran",
      accept ? <>Dengan menerima penawaran <b>{q.no}</b>, tim kami akan menyiapkan kontrak sewa.</> : <>Penawaran <b>{q.no}</b> akan ditolak. Mohon sebutkan alasannya.</>,
      { tone: accept ? "success" : "danger", withReason: !accept });
    if (!res) return;
    const note = accept ? `${q.no} diterima melalui portal pelanggan` : `${q.no} ditolak: ${res}`;
    patch("quotations", q.id, { status: accept ? "accepted" : "rejected", note: accept ? q.note : `${q.note}\nAlasan penolakan customer: ${res}`.trim() });
    const d = deals.find((x) => x.id === q.dealId);
    if (d) patch("deals", d.id, { stage: accept ? "won" : "lost", history: [...d.history, { date: todayISO(), action: accept ? "Won" : "Lost", note }] });
    toast(accept ? "Penawaran diterima. Tim kami akan menghubungi Anda untuk kontrak." : "Penawaran ditolak");
    setView(null);
  };

  return (
    <div ref={ref}>
      <PageHeader icon={FileText} title="Penawaran" description="Penawaran harga yang dikirim untuk pengajuan Anda" />
      <DataTable rows={mine} search={(q) => q.no} empty="Belum ada penawaran" onRowClick={setView}
        columns={[
          { key: "no", header: "No. Penawaran", render: (q) => <div><div className="font-mono text-xs font-semibold">{q.no}</div><div className="text-xs text-slate-500">{deals.find((d) => d.id === q.dealId)?.title}</div></div> },
          { key: "d", header: "Tanggal", render: (q) => fmtDate(q.date) },
          { key: "v", header: "Berlaku s.d.", render: (q) => <span className={q.status === "sent" && q.validUntil < todayISO() ? "text-rose-600" : ""}>{fmtDate(q.validUntil)}</span> },
          { key: "t", header: "Nilai Kontrak", align: "right", render: (q) => fmtIDR(qTotal(q)) },
          { key: "s", header: "Status", render: (q) => <StatusBadge status={q.status === "sent" ? "sent" : q.status} /> },
          { key: "a", header: "", align: "right", render: (q) => (
            <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
              {q.status === "sent" && <>
                <Button size="sm" variant="success" icon={Check} onClick={() => decide(q, true)}>Terima</Button>
                <Button size="sm" variant="secondary" icon={X} onClick={() => decide(q, false)}>Tolak</Button>
              </>}
              <IconButton icon={Eye} title="Detail" onClick={() => setView(q)} />
            </div>
          ) },
        ]} />

      <Modal open={!!view} onClose={() => setView(null)} size="lg" title={`Penawaran ${view?.no ?? ""}`}
        footer={view?.status === "sent" && <>
          <Button variant="secondary" icon={X} onClick={() => decide(view, false)}>Tolak</Button>
          <Button variant="success" icon={Check} onClick={() => decide(view, true)}>Terima Penawaran</Button>
        </>}>
        {view && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <KV label="Dari">{settings.companyName}</KV>
              <KV label="Tanggal">{fmtDate(view.date)}</KV>
              <KV label="Berlaku s.d.">{fmtDate(view.validUntil)}</KV>
              <KV label="Status"><StatusBadge status={view.status} /></KV>
            </div>
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="p-2 text-left">Uraian</th><th className="p-2 text-right">Qty</th><th className="p-2 text-right">Durasi</th><th className="p-2 text-right">Harga</th><th className="p-2 text-right">Jumlah</th></tr></thead>
                <tbody>
                  {view.items.map((it) => (
                    <tr key={it.id} className="border-t border-slate-100">
                      <td className="p-2">{itemLabel(it)}</td>
                      <td className="p-2 text-right">{it.qty}</td>
                      <td className="p-2 text-right">{it.months} {durationUnit(it.kind)}</td>
                      <td className="p-2 text-right tabular-nums">{fmtIDR(it.price)}<span className="text-xs text-slate-400">/{it.kind === "daily" ? "hari" : "bln"}</span></td>
                      <td className="p-2 text-right tabular-nums">{fmtIDR(it.qty * it.months * it.price)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot><tr className="border-t-2 border-slate-200 bg-slate-50 font-semibold"><td className="p-2" colSpan={4}>Total Nilai Kontrak</td><td className="p-2 text-right tabular-nums">{fmtIDR(qTotal(view))}</td></tr></tfoot>
              </table>
            </div>
            {view.note && <p className="whitespace-pre-line text-xs text-slate-500">{view.note}</p>}
          </div>
        )}
      </Modal>
      {node}
    </div>
  );
}
