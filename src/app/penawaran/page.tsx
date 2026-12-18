"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Calculator, Check, FileSignature, FileText, Pencil, Plus, Printer, Send, X } from "lucide-react";
import { Button, DataTable, Field, IconButton, Input, KV, Modal, PageHeader, Select, Tabs, Textarea, toast, useConfirm } from "@/components/ui";
import { StatusBadge } from "@/components/status";
import { Flow } from "@/components/Flow";
import { ItemsEditor } from "@/components/ItemsEditor";
import { useLookup, useStore } from "@/lib/store";
import { UNIT_TYPES } from "@/lib/options";
import { useQueryParam } from "@/lib/useQueryParam";
import { useStaggerIn } from "@/lib/anim";
import { costCalc } from "@/lib/ar";
import { durationUnit, itemLabel } from "@/lib/kinds";
import type { Quotation, QuotationStatus } from "@/lib/types";
import { addDays, fmtDate, fmtIDR, nextNo, todayISO, uid } from "@/lib/format";

const qTotal = (q: Quotation) => q.items.reduce((s, i) => s + i.qty * i.price * i.months, 0);
const qMonthly = (q: Quotation) => q.items.reduce((s, i) => s + (i.kind === "daily" ? 0 : i.qty * i.price), 0);

export default function PenawaranPage() {
  const ref = useStaggerIn<HTMLDivElement>();
  const router = useRouter();
  const { quotations, deals, customers, contracts, costStructures, settings, upsert, patch } = useStore();
  const lk = useLookup();
  const dealParam = useQueryParam("deal");
  const [tab, setTab] = useState<"all" | QuotationStatus>("all");
  const [edit, setEdit] = useState<Quotation | null>(null);
  const [print, setPrint] = useState<Quotation | null>(null);
  const { ask, node } = useConfirm();

  const custOpts = customers.filter((c) => c.status === "active" || c.status === "pending").map((c) => ({ value: c.id, label: `${c.code} - ${c.name}` }));
  const blank = (dealId?: string): Quotation => {
    const d = deals.find((x) => x.id === dealId);
    return {
      id: uid(), no: nextNo("QUO", quotations), dealId: d?.id, customerId: d?.customerId ?? custOpts[0]?.value ?? "",
      date: todayISO(), validUntil: addDays(todayISO(), 30), status: "draft", note: `Harga belum termasuk PPN ${settings.taxPct}%`,
      items: d
        ? d.items.map((it) => {
            const cs = costStructures.find((c) => c.dealId === d.id && c.itemId === it.id);
            return { id: uid(), kind: it.kind, unitType: it.unitType, qty: it.qty, months: it.duration, price: cs ? costCalc(cs).sellPrice : 0, sourceItemId: it.id };
          })
        : [{ id: uid(), kind: "unit", unitType: UNIT_TYPES[0], qty: 1, months: 12, price: 0 }],
    };
  };

  useEffect(() => {
    if (dealParam) setEdit(blank(dealParam));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dealParam]);

  const setStatus = async (q: Quotation, status: QuotationStatus) => {
    const label = { sent: "Kirim ke customer", accepted: "Customer menerima", rejected: "Customer menolak", draft: "Draft" }[status];
    if (!(await ask(label, <>Penawaran <b>{q.no}</b> akan diubah statusnya.</>, { tone: status === "rejected" ? "danger" : "primary" }))) return;
    patch("quotations", q.id, { status });
    const d = deals.find((x) => x.id === q.dealId);
    if (d && status !== "draft") {
      const stage = status === "accepted" ? "won" : status === "rejected" ? "lost" : "quoted";
      const action = status === "accepted" ? "Won" : status === "rejected" ? "Lost" : "Penawaran dikirim";
      patch("deals", d.id, { stage, history: [...d.history, { date: todayISO(), action, note: q.no }] });
    }
    toast("Status penawaran diperbarui");
  };

  const rows = [...(tab === "all" ? quotations : quotations.filter((q) => q.status === tab))].reverse();

  return (
    <div ref={ref}>
      <PageHeader icon={FileText} title="Penawaran (Quotation)" description="Penawaran harga sewa unit kepada customer"
        actions={<Button icon={Plus} onClick={() => setEdit(blank())}>Penawaran Baru</Button>} />
      <Flow active="/penawaran" />
      <DataTable rows={rows} search={(q) => `${q.no} ${lk.customer.get(q.customerId)?.name}`}
        toolbar={<Tabs value={tab} onChange={setTab} tabs={[{ value: "all", label: "Semua" }, { value: "draft", label: "Draft" }, { value: "sent", label: "Terkirim" }, { value: "accepted", label: "Diterima" }, { value: "rejected", label: "Ditolak" }]} />}
        columns={[
          { key: "no", header: "No. Penawaran", render: (q) => <div><div className="font-mono text-xs font-semibold">{q.no}</div><div className="text-[11px] text-slate-400">{deals.find((d) => d.id === q.dealId)?.no ?? "Tanpa prospect"}</div></div> },
          { key: "d", header: "Tanggal", render: (q) => <div><div>{fmtDate(q.date)}</div><div className="text-[11px] text-slate-400">s/d {fmtDate(q.validUntil)}</div></div> },
          { key: "c", header: "Customer", render: (q) => lk.customer.get(q.customerId)?.name },
          { key: "u", header: "Unit", align: "right", render: (q) => q.items.reduce((s, i) => s + i.qty, 0) },
          { key: "m", header: "Nilai / Bulan", align: "right", render: (q) => fmtIDR(qMonthly(q)) },
          { key: "t", header: "Total Kontrak", align: "right", render: (q) => fmtIDR(qTotal(q)) },
          { key: "cs", header: "Cost Str.", align: "center", render: (q) => {
            const d = deals.find((x) => x.id === q.dealId);
            if (!d) return <span className="text-slate-300">-</span>;
            const n = d.items.filter((it) => costStructures.some((c) => c.dealId === d.id && c.itemId === it.id)).length;
            return <span className={n === d.items.length ? "font-semibold text-emerald-600" : "font-semibold text-amber-600"}>{n}/{d.items.length}</span>;
          } },
          { key: "s", header: "Status", render: (q) => <StatusBadge status={q.status} /> },
          { key: "a", header: "", align: "right", render: (q) => {
            const hasContract = contracts.some((k) => k.quotationId === q.id);
            return (
              <div className="flex justify-end">
                <IconButton icon={Printer} title="Cetak" onClick={() => setPrint(q)} />
                {q.dealId && <IconButton icon={Calculator} title="Cost Structure" tone="brand" onClick={() => router.push(`/cost-structure?p=${q.dealId}`)} />}
                {q.status === "draft" && <>
                  <IconButton icon={Pencil} title="Ubah" onClick={() => setEdit(structuredClone(q))} />
                  <IconButton icon={Send} title="Kirim" tone="brand" onClick={() => setStatus(q, "sent")} />
                </>}
                {q.status === "sent" && <>
                  <IconButton icon={Check} title="Diterima" tone="emerald" onClick={() => setStatus(q, "accepted")} />
                  <IconButton icon={X} title="Ditolak" tone="rose" onClick={() => setStatus(q, "rejected")} />
                </>}
                {q.status === "accepted" && !hasContract && (
                  <Button size="sm" icon={FileSignature} onClick={() => router.push(`/kontrak?q=${q.id}`)}>Buat Kontrak</Button>
                )}
              </div>
            );
          } },
        ]} />

      <Modal open={!!edit} onClose={() => setEdit(null)} size="lg" title="Penawaran"
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Batal</Button><Button onClick={() => {
          if (!edit) return;
          if (!edit.customerId || !edit.items.length) return toast("Customer & item wajib diisi", "error");
          if (edit.items.some((i) => i.qty <= 0)) return toast("Qty harus > 0", "error");
          upsert("quotations", edit);
          if (edit.dealId) patch("deals", edit.dealId, { estValue: qTotal(edit) });
          toast("Penawaran tersimpan"); setEdit(null);
          if (dealParam) router.replace("/penawaran");
        }}>Simpan</Button></>}>
        {edit && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Field label="No. Penawaran"><Input value={edit.no} disabled /></Field>
              <Field label="Tanggal"><Input type="date" value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} /></Field>
              <Field label="Berlaku s/d"><Input type="date" value={edit.validUntil} onChange={(e) => setEdit({ ...edit, validUntil: e.target.value })} /></Field>
              <Field label="Referensi Prospect"><Select value={edit.dealId ?? ""} placeholder="-" options={deals.filter((d) => d.customerId === edit.customerId).map((d) => ({ value: d.id, label: d.no }))} onChange={(e) => setEdit({ ...edit, dealId: e.target.value || undefined })} /></Field>
            </div>
            <Field label="Customer" required><Select value={edit.customerId} options={custOpts} onChange={(e) => setEdit({ ...edit, customerId: e.target.value })} /></Field>
            <ItemsEditor items={edit.items} mode="quotation" onChange={(items) => setEdit({ ...edit, items: items.map((i) => ({ ...i, months: i.months ?? 12 })) })} />
            <Field label="Catatan / Syarat"><Textarea rows={2} value={edit.note} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></Field>
          </div>
        )}
      </Modal>

      <Modal open={!!print} onClose={() => setPrint(null)} size="lg" title="Pratinjau Penawaran"
        footer={<Button icon={Printer} onClick={() => window.print()}>Cetak</Button>}>
        {print && (
          <div className="space-y-5 text-sm">
            <div className="flex justify-between border-b pb-4">
              <div><div className="text-lg font-semibold text-brand-700">{settings.companyName}</div><div className="text-slate-500">Surat Penawaran Harga Sewa Kendaraan</div></div>
              <div className="text-right"><div className="font-mono font-semibold">{print.no}</div><div className="text-slate-500">{fmtDate(print.date)}</div></div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <KV label="Kepada">{lk.customer.get(print.customerId)?.name}<div className="text-xs font-normal text-slate-500">{lk.customer.get(print.customerId)?.address}</div></KV>
              <KV label="Berlaku Hingga">{fmtDate(print.validUntil)}</KV>
            </div>
            <table className="w-full border text-sm">
              <thead className="bg-slate-50"><tr><th className="p-2 text-left">Unit</th><th className="p-2">Qty</th><th className="p-2">Durasi</th><th className="p-2 text-right">Harga</th><th className="p-2 text-right">Total</th></tr></thead>
              <tbody>{print.items.map((i) => (
                <tr key={i.id} className="border-t"><td className="p-2">{itemLabel(i)}</td><td className="p-2 text-center">{i.qty}</td><td className="p-2 text-center">{i.months} {durationUnit(i.kind)}</td><td className="p-2 text-right">{fmtIDR(i.price)}<span className="text-[10px] text-slate-400">/{i.kind === "daily" ? "hari" : "bln"}</span></td><td className="p-2 text-right">{fmtIDR(i.price * i.qty * i.months)}</td></tr>
              ))}</tbody>
              <tfoot><tr className="border-t font-semibold"><td colSpan={4} className="p-2 text-right">Total Nilai Kontrak</td><td className="p-2 text-right">{fmtIDR(qTotal(print))}</td></tr></tfoot>
            </table>
            <p className="text-xs text-slate-500">{print.note}</p>
          </div>
        )}
      </Modal>
      {node}
    </div>
  );
}
