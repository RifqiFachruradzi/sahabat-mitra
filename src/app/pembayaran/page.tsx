"use client";
import { useMemo, useState } from "react";
import { Banknote, Eye, Link2, Plus, Sparkles, Trash2 } from "lucide-react";
import { Badge, Button, DataTable, Field, IconButton, Input, KV, Modal, NumberInput, PageHeader, Select, Stat, Textarea, toast, useConfirm } from "@/components/ui";
import { Flow } from "@/components/Flow";
import { useInvoiceViews, useLookup, useStore } from "@/lib/store";
import { useOptions } from "@/lib/options";
import { useStaggerIn } from "@/lib/anim";
import { paymentAllocated } from "@/lib/ar";
import type { Payment } from "@/lib/types";
import { fmtCompact, fmtDate, fmtIDR, nextNo, todayISO, uid } from "@/lib/format";

export default function PembayaranPage() {
  const ref = useStaggerIn<HTMLDivElement>();
  const { payments, upsert, remove } = useStore();
  const views = useInvoiceViews();
  const lk = useLookup();
  const opt = useOptions();
  const [edit, setEdit] = useState<Payment | null>(null);
  const [isNew, setIsNew] = useState(true);
  const [view, setView] = useState<Payment | null>(null);
  const { ask, node } = useConfirm();

  // outstanding excluding the allocations of the payment being edited
  const openFor = useMemo(() => {
    if (!edit) return [];
    const original = payments.find((p) => p.id === edit.id);
    return views
      .filter((v) => v.customerId === edit.customerId && v.status === "posted")
      .map((v) => ({ ...v, avail: v.outstanding + (original?.allocations.find((a) => a.invoiceId === v.id)?.amount ?? 0) }))
      .filter((v) => v.avail > 0)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [edit, views, payments]);

  const allocated = edit ? paymentAllocated(edit) : 0;

  const autoAllocate = () => {
    if (!edit) return;
    let rest = edit.amount;
    const allocations = [];
    for (const v of openFor) {
      if (rest <= 0) break;
      const a = Math.min(rest, v.avail);
      allocations.push({ invoiceId: v.id, amount: a });
      rest -= a;
    }
    setEdit({ ...edit, allocations });
  };

  const setAlloc = (invoiceId: string, amount: number) => {
    if (!edit) return;
    const others = edit.allocations.filter((a) => a.invoiceId !== invoiceId);
    setEdit({ ...edit, allocations: amount > 0 ? [...others, { invoiceId, amount }] : others });
  };

  const save = () => {
    if (!edit) return;
    if (!edit.customerId || edit.amount <= 0) return toast("Customer & jumlah wajib diisi", "error");
    if (allocated > edit.amount) return toast("Alokasi melebihi jumlah pembayaran", "error");
    for (const a of edit.allocations) {
      const v = openFor.find((x) => x.id === a.invoiceId);
      if (!v || a.amount > v.avail) return toast("Alokasi melebihi sisa piutang invoice", "error");
    }
    upsert("payments", edit);
    toast(edit.amount - allocated > 0 ? `Pembayaran tersimpan. Unapplied: ${fmtIDR(edit.amount - allocated)}` : "Pembayaran tersimpan & teralokasi penuh");
    setEdit(null);
  };

  const month = todayISO().slice(0, 7);
  const unapplied = payments.reduce((s, p) => s + (p.amount - paymentAllocated(p)), 0);

  return (
    <div ref={ref}>
      <PageHeader icon={Banknote} title="Penerimaan Pembayaran" description="Pencatatan pembayaran customer & alokasi ke invoice"
        actions={<Button icon={Plus} onClick={() => { setIsNew(true); setEdit({ id: uid(), no: nextNo("RCV", payments), customerId: "", date: todayISO(), amount: 0, method: "transfer", bankRef: "", allocations: [], note: "" }); }}>Terima Pembayaran</Button>} />
      <Flow active="/pembayaran" />
      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat icon={Banknote} label="Diterima Bulan Ini" value={payments.filter((p) => p.date.startsWith(month)).reduce((s, p) => s + p.amount, 0)} format={fmtCompact} tone="emerald" />
        <Stat icon={Banknote} label="Total Penerimaan (YTD)" value={payments.filter((p) => p.date.startsWith(month.slice(0, 4))).reduce((s, p) => s + p.amount, 0)} format={fmtCompact} />
        <Stat icon={Link2} label="Unapplied Cash" value={unapplied} format={fmtCompact} tone="amber" hint="Pembayaran belum dialokasikan ke invoice" />
      </div>
      <DataTable rows={[...payments].sort((a, b) => b.date.localeCompare(a.date))} search={(p) => `${p.no} ${p.bankRef} ${lk.customer.get(p.customerId)?.name}`}
        columns={[
          { key: "no", header: "No. Penerimaan", render: (p) => <span className="font-mono text-xs font-semibold">{p.no}</span> },
          { key: "d", header: "Tanggal", render: (p) => fmtDate(p.date) },
          { key: "c", header: "Customer", render: (p) => lk.customer.get(p.customerId)?.name },
          { key: "m", header: "Metode / Ref", render: (p) => <div className="text-xs"><div className="font-medium capitalize">{p.method}</div><div className="text-slate-500">{p.bankRef}</div></div> },
          { key: "a", header: "Jumlah", align: "right", render: (p) => fmtIDR(p.amount) },
          { key: "al", header: "Alokasi", render: (p) => { const u = p.amount - paymentAllocated(p); return u > 0 ? <Badge tone="amber">Unapplied {fmtCompact(u)}</Badge> : <Badge tone="emerald">{p.allocations.length} invoice</Badge>; } },
          { key: "x", header: "", align: "right", render: (p) => (
            <div className="flex justify-end">
              <IconButton icon={Eye} title="Detail" onClick={() => setView(p)} />
              <IconButton icon={Link2} title="Alokasi ulang" tone="brand" onClick={() => { setIsNew(false); setEdit(structuredClone(p)); }} />
              <IconButton icon={Trash2} title="Hapus / reverse" tone="rose" onClick={async () => {
                if (await ask("Reverse pembayaran?", `Pembayaran ${p.no} akan dihapus dan piutang terkait kembali terbuka.`, { tone: "danger" })) { remove("payments", p.id); toast("Pembayaran di-reverse"); }
              }} />
            </div>
          ) },
        ]} />

      <Modal open={!!edit} onClose={() => setEdit(null)} size="lg" title={isNew ? "Terima Pembayaran" : `Alokasi ${edit?.no}`}
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Batal</Button><Button onClick={save}>Simpan</Button></>}>
        {edit && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Field label="No."><Input value={edit.no} disabled /></Field>
              <Field label="Tanggal"><Input type="date" value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} /></Field>
              <Field label="Metode"><Select value={edit.method} options={[{ value: "transfer", label: "Transfer Bank" }, { value: "giro", label: "Giro / Cek" }, { value: "cash", label: "Tunai" }]} onChange={(e) => setEdit({ ...edit, method: e.target.value as Payment["method"] })} /></Field>
              <Field label="Ref. Bank"><Input value={edit.bankRef} onChange={(e) => setEdit({ ...edit, bankRef: e.target.value })} /></Field>
              <Field label="Customer" required className="sm:col-span-2"><Select value={edit.customerId} placeholder="Pilih customer" disabled={!isNew} options={opt.allCustomers} onChange={(e) => setEdit({ ...edit, customerId: e.target.value, allocations: [] })} /></Field>
              <Field label="Jumlah Diterima (Rp)" required className="sm:col-span-2"><NumberInput value={edit.amount} onChange={(v) => setEdit({ ...edit, amount: v })} /></Field>
            </div>
            {edit.customerId && (
              <div className="rounded-lg border border-slate-200">
                <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2">
                  <span className="text-xs font-semibold uppercase text-slate-500">Invoice Outstanding</span>
                  <Button size="sm" variant="secondary" icon={Sparkles} onClick={autoAllocate}>Auto-alokasi (FIFO)</Button>
                </div>
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="p-2 text-left">Invoice</th><th className="p-2 text-left">Jatuh Tempo</th><th className="p-2 text-right">Sisa</th><th className="w-44 p-2 text-right">Alokasi</th></tr></thead>
                  <tbody>
                    {openFor.map((v) => (
                      <tr key={v.id} className="border-t border-slate-100">
                        <td className="p-2 font-mono text-xs">{v.no}</td>
                        <td className={`p-2 text-xs ${v.daysOverdue > 0 ? "text-rose-600" : ""}`}>{fmtDate(v.dueDate)}</td>
                        <td className="p-2 text-right tabular-nums">{fmtIDR(v.avail)}</td>
                        <td className="p-1.5"><NumberInput value={edit.allocations.find((a) => a.invoiceId === v.id)?.amount ?? 0} onChange={(n) => setAlloc(v.id, n)} /></td>
                      </tr>
                    ))}
                    {!openFor.length && <tr><td colSpan={4} className="p-4 text-center text-slate-400">Tidak ada invoice outstanding — pembayaran akan tercatat sebagai uang muka (unapplied)</td></tr>}
                  </tbody>
                </table>
                <div className="flex justify-end gap-6 border-t border-slate-100 px-3 py-2 text-sm">
                  <span>Teralokasi: <b>{fmtIDR(allocated)}</b></span>
                  <span className={edit.amount - allocated < 0 ? "text-rose-600" : "text-amber-600"}>Unapplied: <b>{fmtIDR(edit.amount - allocated)}</b></span>
                </div>
              </div>
            )}
            <Field label="Catatan"><Textarea rows={2} value={edit.note} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></Field>
          </div>
        )}
      </Modal>

      <Modal open={!!view} onClose={() => setView(null)} title={`Pembayaran ${view?.no ?? ""}`}>
        {view && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <KV label="Customer">{lk.customer.get(view.customerId)?.name}</KV>
              <KV label="Tanggal">{fmtDate(view.date)}</KV>
              <KV label="Jumlah">{fmtIDR(view.amount)}</KV>
              <KV label="Metode / Ref">{view.method} &middot; {view.bankRef}</KV>
            </div>
            <table className="w-full border text-sm">
              <thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="p-2 text-left">Invoice</th><th className="p-2 text-right">Dialokasikan</th></tr></thead>
              <tbody>{view.allocations.map((a) => <tr key={a.invoiceId} className="border-t"><td className="p-2 font-mono text-xs">{views.find((v) => v.id === a.invoiceId)?.no}</td><td className="p-2 text-right">{fmtIDR(a.amount)}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </Modal>
      {node}
    </div>
  );
}
