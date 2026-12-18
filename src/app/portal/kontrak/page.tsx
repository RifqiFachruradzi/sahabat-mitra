"use client";
import { useMemo, useState } from "react";
import { Eye, FileSignature } from "lucide-react";
import { Card, DataTable, IconButton, KV, Modal, PageHeader, Stat } from "@/components/ui";
import { StatusBadge } from "@/components/status";
import { MissingEntity } from "@/components/AccountStatus";
import { useInvoiceViews, useStore } from "@/lib/store";
import { useMyCustomer } from "@/lib/portal";
import { contractMonthly } from "@/lib/ar";
import { durationUnit, itemLabel } from "@/lib/kinds";
import { useStaggerIn } from "@/lib/anim";
import type { Contract } from "@/lib/types";
import { fmtDate, fmtIDR, fmtNum } from "@/lib/format";

export default function PortalKontrak() {
  const ref = useStaggerIn<HTMLDivElement>();
  const me = useMyCustomer();
  const { contracts, units, drivers } = useStore();
  const allViews = useInvoiceViews();
  const [view, setView] = useState<Contract | null>(null);
  const mine = useMemo(() => contracts.filter((k) => k.customerId === me?.id && k.status !== "draft").reverse(), [contracts, me]);
  if (!me) return <MissingEntity what="pelanggan" />;
  const active = mine.filter((k) => k.status === "active");
  const invOf = (k: Contract) => allViews.filter((v) => v.contractId === k.id && v.status === "posted");

  return (
    <div ref={ref}>
      <PageHeader icon={FileSignature} title="Kontrak" description="Kontrak sewa unit dan tenaga kerja yang berjalan" />
      <div data-anim className="mb-5 grid gap-4 sm:grid-cols-3">
        <Stat icon={FileSignature} label="Kontrak Aktif" value={active.length} format={fmtNum} />
        <Stat icon={FileSignature} label="Total Kontrak" value={mine.length} format={fmtNum} />
        <Stat icon={FileSignature} label="Nilai Sewa / Bulan (aktif)" value={active.reduce((s, k) => s + contractMonthly(k), 0)} format={fmtIDR} />
      </div>
      <DataTable rows={mine} search={(k) => `${k.no} ${k.items.map((it) => itemLabel(it)).join(" ")}`} empty="Belum ada kontrak" onRowClick={setView}
        columns={[
          { key: "no", header: "No. Kontrak", render: (k) => <span className="font-mono text-xs font-semibold">{k.no}</span> },
          { key: "p", header: "Periode", render: (k) => `${fmtDate(k.startDate)} - ${fmtDate(k.endDate)}` },
          { key: "i", header: "Isi Kontrak", render: (k) => <div className="text-xs">{k.items.map((it) => <div key={it.id}>{it.qty}× {itemLabel(it)}{it.kind === "daily" ? ` (${it.days ?? 0} ${durationUnit("daily")})` : ""}</div>)}</div> },
          { key: "m", header: "Tagihan / Bulan", align: "right", render: (k) => fmtIDR(contractMonthly(k)) },
          { key: "t", header: "Termin", align: "right", render: (k) => `${k.termDays} hari` },
          { key: "s", header: "Status", render: (k) => <StatusBadge status={k.status} /> },
          { key: "a", header: "", align: "right", render: (k) => <IconButton icon={Eye} title="Detail" onClick={(e) => { e.stopPropagation(); setView(k); }} /> },
        ]} />

      <Modal open={!!view} onClose={() => setView(null)} size="lg" title={`Kontrak ${view?.no ?? ""}`}>
        {view && (() => {
          const myUnits = units.filter((u) => u.contractId === view.id);
          const myDrivers = drivers.filter((d) => d.contractId === view.id);
          const inv = invOf(view);
          return (
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <KV label="Mulai">{fmtDate(view.startDate)}</KV>
                <KV label="Berakhir">{fmtDate(view.endDate)}</KV>
                <KV label="Termin Pembayaran">{view.termDays} hari</KV>
                <KV label="Status"><StatusBadge status={view.status} /></KV>
              </div>
              <Card title="Isi Kontrak" bodyClass="p-0">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="p-2 text-left">Uraian</th><th className="p-2 text-right">Qty</th><th className="p-2 text-right">Harga</th><th className="p-2 text-right">Jumlah</th></tr></thead>
                  <tbody>{view.items.map((it) => (
                    <tr key={it.id} className="border-t border-slate-100">
                      <td className="p-2">{itemLabel(it)}</td>
                      <td className="p-2 text-right">{it.qty}</td>
                      <td className="p-2 text-right tabular-nums">{fmtIDR(it.price)}<span className="text-[10px] text-slate-400"> /{it.kind === "daily" ? "hari" : "bln"}</span></td>
                      <td className="p-2 text-right tabular-nums">{fmtIDR(it.qty * it.price * (it.kind === "daily" ? it.days ?? 1 : 1))}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </Card>
              <Card title="Unit & Tenaga Kerja Ditempatkan" bodyClass="p-0">
                {myUnits.length + myDrivers.length === 0 ? <div className="p-4 text-sm text-slate-500">Belum ada penempatan</div> : (
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="p-2 text-left">Jenis</th><th className="p-2 text-left">Keterangan</th><th className="p-2 text-left">Identitas</th></tr></thead>
                    <tbody>
                      {myUnits.map((u) => <tr key={u.id} className="border-t border-slate-100"><td className="p-2">Unit</td><td className="p-2">{u.type} · {u.brand} {u.model} {u.year}</td><td className="p-2 font-mono text-xs">{u.plate}</td></tr>)}
                      {myDrivers.map((d) => <tr key={d.id} className="border-t border-slate-100"><td className="p-2">Tenaga Kerja</td><td className="p-2">{d.name}</td><td className="p-2 text-xs">{d.phone || "-"}</td></tr>)}
                    </tbody>
                  </table>
                )}
              </Card>
              <div className="grid grid-cols-3 gap-4 rounded-lg border border-slate-200 p-4">
                <KV label="Invoice Terbit">{inv.length}</KV>
                <KV label="Total Tagihan">{fmtIDR(inv.reduce((s, v) => s + v.total, 0))}</KV>
                <KV label="Sisa Tagihan">{fmtIDR(inv.reduce((s, v) => s + v.outstanding, 0))}</KV>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
