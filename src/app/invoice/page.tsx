"use client";
import { useMemo, useState } from "react";
import { Ban, CalendarPlus, Eye, Pencil, Plus, Printer, ReceiptText, Send, Trash2 } from "lucide-react";
import { Button, Card, DataTable, Field, IconButton, Input, KV, Modal, NumberInput, PageHeader, Select, Stat, Tabs, Textarea, toast, useConfirm } from "@/components/ui";
import { StatusBadge } from "@/components/status";
import { Flow } from "@/components/Flow";
import { useInvoiceViews, useLookup, useStore } from "@/lib/store";
import { useOptions } from "@/lib/options";
import { useStaggerIn } from "@/lib/anim";
import { itemLabel } from "@/lib/kinds";
import { invoiceSubtotal, invoiceTax, invoiceTotal, type InvoiceView } from "@/lib/ar";
import type { Invoice, InvoiceLine } from "@/lib/types";
import { addDays, fmtCompact, fmtDate, fmtIDR, fmtPeriod, nextNo, todayISO, uid } from "@/lib/format";

type TabT = "all" | "draft" | "open" | "overdue" | "paid" | "cancelled";

export default function InvoicePage() {
  const ref = useStaggerIn<HTMLDivElement>();
  const store = useStore();
  const { invoices, contracts, customers, otherCosts, payments, returs, settings, upsert, patch, remove } = store;
  const views = useInvoiceViews();
  const lk = useLookup();
  const opt = useOptions();
  const [tab, setTab] = useState<TabT>("all");
  const [edit, setEdit] = useState<Invoice | null>(null);
  const [view, setView] = useState<InvoiceView | null>(null);
  const [gen, setGen] = useState<string | null>(null);
  const { ask, node } = useConfirm();

  const filtered = useMemo(() => {
    const list = [...views].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.no.localeCompare(a.no)));
    if (tab === "all") return list;
    if (tab === "open") return list.filter((v) => v.displayStatus === "open" || v.displayStatus === "partial");
    if (tab === "paid") return list.filter((v) => v.displayStatus === "paid" || v.displayStatus === "cleared");
    return list.filter((v) => v.displayStatus === tab);
  }, [views, tab]);

  const posted = views.filter((v) => v.status === "posted");
  const cnt = (f: (v: InvoiceView) => boolean) => views.filter(f).length;

  const blank = (): Invoice => {
    const c = customers.find((x) => x.id === opt.activeCustomers[0]?.value);
    return {
      id: uid(), no: nextNo("INV", invoices), customerId: c?.id ?? "", segmentId: c?.segmentId ?? "", date: todayISO(),
      dueDate: addDays(todayISO(), c?.termDays ?? 30), period: todayISO().slice(0, 7), taxPct: settings.taxPct, status: "draft", note: "", writeOff: 0,
      lines: [{ id: uid(), description: "", qty: 1, price: 0, source: "manual" }],
    };
  };

  const generate = (period: string) => {
    const date = `${period}-01`;
    let created = 0;
    let list = [...invoices];
    for (const k of contracts.filter((x) => x.status === "active" && x.startDate <= `${period}-31` && x.endDate >= date)) {
      if (list.some((i) => i.contractId === k.id && i.period === period && i.status !== "cancelled")) continue;
      const cus = customers.find((c) => c.id === k.customerId);
      if (cus?.status !== "active") continue;
      const ocs = otherCosts.filter((o) => o.contractId === k.id && o.billable && !o.invoiceId && o.date <= addDays(date, 30));
      const inv: Invoice = {
        id: uid(), no: nextNo("INV", list, date), customerId: k.customerId, contractId: k.id, segmentId: k.segmentId,
        date, dueDate: addDays(date, k.termDays), period, taxPct: settings.taxPct, status: "draft", note: `Tagihan sewa periode ${fmtPeriod(period)}`, writeOff: 0,
        lines: [
          ...k.items
            .filter((it) => it.kind !== "daily" || k.startDate.slice(0, 7) === period)
            .map((it): InvoiceLine => it.kind === "daily"
              ? { id: uid(), description: `${itemLabel(it)} (${it.qty} unit × ${it.days ?? 1} hari)`, qty: it.qty * (it.days ?? 1), price: it.price, source: "rental" }
              : { id: uid(), description: `${itemLabel(it)} - ${fmtPeriod(period)}`, qty: it.qty, price: it.price, source: it.kind === "driver" ? "driver" : "rental" }),
          ...ocs.map((o): InvoiceLine => ({ id: uid(), description: `${o.category} (${o.no})`, qty: 1, price: o.amount, source: "other", refId: o.id })),
        ],
      };
      upsert("invoices", inv);
      ocs.forEach((o) => patch("otherCosts", o.id, { invoiceId: inv.id }));
      list = [...list, inv];
      created++;
    }
    toast(created ? `${created} draft invoice dibuat untuk ${fmtPeriod(period)}` : "Tidak ada kontrak yang perlu ditagih untuk periode ini", created ? "success" : "info");
    setGen(null);
    if (created) setTab("draft");
  };

  const post = async (v: InvoiceView) => {
    const c = customers.find((x) => x.id === v.customerId)!;
    if (c.status === "blocked") return toast(`Customer ${c.name} diblokir — invoice tidak dapat diposting`, "error");
    const out = views.filter((x) => x.customerId === c.id).reduce((s, x) => s + x.outstanding, 0);
    const over = out + v.total > c.creditLimit;
    if (!(await ask("Posting invoice", <>Invoice <b>{v.no}</b> senilai <b>{fmtIDR(v.total)}</b> akan diposting ke AR.{over && <div className="mt-2 rounded bg-amber-50 p-2 text-amber-800">Peringatan: outstanding melebihi credit limit ({fmtIDR(c.creditLimit)}).</div>}</>))) return;
    patch("invoices", v.id, { status: "posted" });
    toast("Invoice diposting");
  };

  const cancel = async (v: InvoiceView) => {
    if (v.paid > 0 || v.returned > 0) return toast("Invoice sudah memiliki pembayaran / retur", "error");
    const r = await ask("Batalkan invoice", `Invoice ${v.no} akan dibatalkan.`, { tone: "danger", withReason: true });
    if (!r) return;
    patch("invoices", v.id, { status: "cancelled", note: `${v.note}\nBatal: ${r}`.trim() });
    otherCosts.filter((o) => o.invoiceId === v.id).forEach((o) => patch("otherCosts", o.id, { invoiceId: undefined }));
    toast("Invoice dibatalkan");
  };

  const saveEdit = () => {
    if (!edit) return;
    if (!edit.customerId || !edit.lines.length) return toast("Customer & baris tagihan wajib diisi", "error");
    upsert("invoices", edit);
    toast("Invoice tersimpan");
    setEdit(null);
  };

  return (
    <div ref={ref}>
      <PageHeader icon={ReceiptText} title="Invoice" description="Penagihan sewa unit, driver & other cost berdasarkan kontrak"
        actions={<>
          <Button variant="secondary" icon={CalendarPlus} onClick={() => setGen(todayISO().slice(0, 7))}>Generate Bulanan</Button>
          <Button icon={Plus} onClick={() => setEdit(blank())}>Invoice Manual</Button>
        </>} />
      <Flow active="/invoice" />
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={ReceiptText} label="Ditagih (bulan ini)" value={posted.filter((v) => v.period === todayISO().slice(0, 7)).reduce((s, v) => s + v.total, 0)} format={fmtCompact} />
        <Stat icon={ReceiptText} label="Outstanding" value={posted.reduce((s, v) => s + v.outstanding, 0)} format={fmtCompact} tone="sky" />
        <Stat icon={ReceiptText} label="Jatuh Tempo" value={posted.filter((v) => v.daysOverdue > 0).reduce((s, v) => s + v.outstanding, 0)} format={fmtCompact} tone="rose" />
        <Stat icon={ReceiptText} label="Draft" value={cnt((v) => v.status === "draft")} format={(n) => `${Math.round(n)} invoice`} tone="amber" />
      </div>
      <DataTable rows={filtered} search={(v) => `${v.no} ${lk.customer.get(v.customerId)?.name} ${v.period}`}
        toolbar={<Tabs value={tab} onChange={setTab} tabs={[
          { value: "all", label: "Semua" },
          { value: "draft", label: "Draft", count: cnt((v) => v.displayStatus === "draft") },
          { value: "open", label: "Open", count: cnt((v) => v.displayStatus === "open" || v.displayStatus === "partial") },
          { value: "overdue", label: "Jatuh Tempo", count: cnt((v) => v.displayStatus === "overdue") },
          { value: "paid", label: "Lunas" },
          { value: "cancelled", label: "Batal" },
        ]} />}
        columns={[
          { key: "no", header: "No. Invoice", render: (v) => <div><div className="font-mono text-xs font-semibold">{v.no}</div><div className="text-[11px] text-slate-400">{fmtPeriod(v.period)}</div></div> },
          { key: "c", header: "Customer", render: (v) => <div><div className="font-medium">{lk.customer.get(v.customerId)?.name}</div><div className="text-xs text-slate-500">{lk.contract.get(v.contractId ?? "")?.no ?? "Non-kontrak"}</div></div> },
          { key: "d", header: "Tgl / Jatuh Tempo", render: (v) => <div className="text-xs"><div>{fmtDate(v.date)}</div><div className={v.daysOverdue > 0 && v.outstanding > 0 ? "font-semibold text-rose-600" : "text-slate-500"}>{fmtDate(v.dueDate)}{v.daysOverdue > 0 && v.outstanding > 0 ? ` (+${v.daysOverdue}h)` : ""}</div></div> },
          { key: "t", header: "Total", align: "right", render: (v) => fmtIDR(v.total) },
          { key: "o", header: "Outstanding", align: "right", render: (v) => <b>{fmtIDR(v.outstanding)}</b> },
          { key: "s", header: "Status", render: (v) => <StatusBadge status={v.displayStatus} /> },
          { key: "a", header: "", align: "right", render: (v) => (
            <div className="flex justify-end">
              <IconButton icon={Eye} title="Detail" onClick={() => setView(v)} />
              {v.status === "draft" && <>
                <IconButton icon={Pencil} title="Ubah" onClick={() => setEdit(structuredClone(invoices.find((i) => i.id === v.id)!))} />
                <IconButton icon={Send} title="Posting" tone="brand" onClick={() => post(v)} />
                <IconButton icon={Trash2} title="Hapus" tone="rose" onClick={() => {
                  otherCosts.filter((o) => o.invoiceId === v.id).forEach((o) => patch("otherCosts", o.id, { invoiceId: undefined }));
                  remove("invoices", v.id); toast("Draft dihapus");
                }} />
              </>}
              {v.status === "posted" && v.outstanding > 0 && <IconButton icon={Ban} title="Batalkan" tone="rose" onClick={() => cancel(v)} />}
            </div>
          ) },
        ]} />

      <Modal open={gen !== null} onClose={() => setGen(null)} size="sm" title="Generate Invoice Bulanan"
        footer={<><Button variant="secondary" onClick={() => setGen(null)}>Batal</Button><Button onClick={() => gen && generate(gen)}>Generate</Button></>}>
        <div className="space-y-3 text-sm text-slate-600">
          <p>Membuat draft invoice untuk seluruh kontrak aktif yang belum ditagih pada periode terpilih, termasuk other cost yang belum ditagihkan.</p>
          <Field label="Periode"><Input type="month" value={gen ?? ""} onChange={(e) => setGen(e.target.value)} /></Field>
        </div>
      </Modal>

      <Modal open={!!edit} onClose={() => setEdit(null)} size="lg" title="Invoice"
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Batal</Button><Button onClick={saveEdit}>Simpan Draft</Button></>}>
        {edit && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Field label="No. Invoice"><Input value={edit.no} disabled /></Field>
              <Field label="Tanggal"><Input type="date" value={edit.date} onChange={(e) => {
                const term = customers.find((c) => c.id === edit.customerId)?.termDays ?? 30;
                setEdit({ ...edit, date: e.target.value, dueDate: addDays(e.target.value, term), period: e.target.value.slice(0, 7) });
              }} /></Field>
              <Field label="Jatuh Tempo" hint="Otomatis dari termin customer"><Input type="date" value={edit.dueDate} onChange={(e) => setEdit({ ...edit, dueDate: e.target.value })} /></Field>
              <Field label="PPN (%)"><NumberInput value={edit.taxPct} onChange={(v) => setEdit({ ...edit, taxPct: v })} /></Field>
              <Field label="Customer (aktif)" required className="sm:col-span-2"><Select value={edit.customerId} options={opt.activeCustomers} onChange={(e) => {
                const c = customers.find((x) => x.id === e.target.value);
                setEdit({ ...edit, customerId: e.target.value, segmentId: c?.segmentId ?? "", dueDate: addDays(edit.date, c?.termDays ?? 30), contractId: undefined });
              }} /></Field>
              <Field label="Kontrak" className="sm:col-span-2"><Select value={edit.contractId ?? ""} placeholder="Non-kontrak" options={contracts.filter((k) => k.customerId === edit.customerId).map((k) => ({ value: k.id, label: k.no }))} onChange={(e) => {
                const k = contracts.find((x) => x.id === e.target.value);
                setEdit({ ...edit, contractId: k?.id, segmentId: k?.segmentId ?? edit.segmentId, dueDate: k ? addDays(edit.date, k.termDays) : edit.dueDate });
              }} /></Field>
            </div>
            <div className="rounded-lg border border-slate-200">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="p-2 text-left">Deskripsi</th><th className="w-20 p-2 text-right">Qty</th><th className="w-40 p-2 text-right">Harga</th><th className="p-2 text-right">Jumlah</th><th /></tr></thead>
                <tbody>{edit.lines.map((l, i) => (
                  <tr key={l.id} className="border-t border-slate-100">
                    <td className="p-1.5"><Input value={l.description} onChange={(e) => setEdit({ ...edit, lines: edit.lines.map((x, j) => j === i ? { ...x, description: e.target.value } : x) })} /></td>
                    <td className="p-1.5"><NumberInput value={l.qty} onChange={(v) => setEdit({ ...edit, lines: edit.lines.map((x, j) => j === i ? { ...x, qty: v } : x) })} /></td>
                    <td className="p-1.5"><NumberInput value={l.price} onChange={(v) => setEdit({ ...edit, lines: edit.lines.map((x, j) => j === i ? { ...x, price: v } : x) })} /></td>
                    <td className="p-1.5 text-right tabular-nums">{fmtIDR(l.qty * l.price)}</td>
                    <td><IconButton icon={Trash2} title="Hapus" tone="rose" onClick={() => setEdit({ ...edit, lines: edit.lines.filter((_, j) => j !== i) })} /></td>
                  </tr>
                ))}</tbody>
              </table>
              <div className="flex items-start justify-between border-t border-slate-100 p-3">
                <Button size="sm" variant="secondary" icon={Plus} onClick={() => setEdit({ ...edit, lines: [...edit.lines, { id: uid(), description: "", qty: 1, price: 0, source: "manual" }] })}>Tambah Baris</Button>
                <div className="w-64 space-y-1 text-sm">
                  <div className="flex justify-between"><span>Subtotal</span><span>{fmtIDR(invoiceSubtotal(edit))}</span></div>
                  <div className="flex justify-between"><span>PPN {edit.taxPct}%</span><span>{fmtIDR(invoiceTax(edit))}</span></div>
                  <div className="flex justify-between border-t pt-1 font-semibold"><span>Total</span><span>{fmtIDR(invoiceTotal(edit))}</span></div>
                </div>
              </div>
            </div>
            <Field label="Catatan"><Textarea rows={2} value={edit.note} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></Field>
          </div>
        )}
      </Modal>

      <Modal open={!!view} onClose={() => setView(null)} size="lg" title={`Invoice ${view?.no ?? ""}`}
        footer={<Button icon={Printer} variant="secondary" onClick={() => window.print()}>Cetak</Button>}>
        {view && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap justify-between gap-3 border-b pb-4">
              <div><div className="text-lg font-semibold text-brand-700">{settings.companyName}</div><div className="text-slate-500">INVOICE / FAKTUR TAGIHAN</div></div>
              <div className="text-right"><StatusBadge status={view.displayStatus} /><div className="mt-1 font-mono font-semibold">{view.no}</div></div>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <KV label="Customer">{lk.customer.get(view.customerId)?.name}</KV>
              <KV label="Kontrak">{lk.contract.get(view.contractId ?? "")?.no ?? "-"}</KV>
              <KV label="Tanggal">{fmtDate(view.date)}</KV>
              <KV label="Jatuh Tempo">{fmtDate(view.dueDate)}</KV>
            </div>
            <table className="w-full border text-sm">
              <thead className="bg-slate-50"><tr><th className="p-2 text-left">Deskripsi</th><th className="p-2 text-right">Qty</th><th className="p-2 text-right">Harga</th><th className="p-2 text-right">Jumlah</th></tr></thead>
              <tbody>{view.lines.map((l) => (<tr key={l.id} className="border-t"><td className="p-2">{l.description}</td><td className="p-2 text-right">{l.qty}</td><td className="p-2 text-right">{fmtIDR(l.price)}</td><td className="p-2 text-right">{fmtIDR(l.qty * l.price)}</td></tr>))}</tbody>
              <tfoot className="text-right">
                <tr className="border-t"><td colSpan={3} className="p-2">Subtotal</td><td className="p-2">{fmtIDR(view.subtotal)}</td></tr>
                <tr><td colSpan={3} className="p-2">PPN {view.taxPct}%</td><td className="p-2">{fmtIDR(view.tax)}</td></tr>
                <tr className="font-semibold"><td colSpan={3} className="p-2">Total</td><td className="p-2">{fmtIDR(view.total)}</td></tr>
                <tr className="text-emerald-700"><td colSpan={3} className="p-2">Pembayaran</td><td className="p-2">({fmtIDR(view.paid)})</td></tr>
                <tr className="text-amber-700"><td colSpan={3} className="p-2">Retur / Credit Note</td><td className="p-2">({fmtIDR(view.returned)})</td></tr>
                {view.writeOff > 0 && <tr className="text-slate-500"><td colSpan={3} className="p-2">Write-off</td><td className="p-2">({fmtIDR(view.writeOff)})</td></tr>}
                <tr className="border-t bg-slate-50 font-semibold"><td colSpan={3} className="p-2">Sisa Piutang</td><td className="p-2">{fmtIDR(view.outstanding)}</td></tr>
              </tfoot>
            </table>
            <Card title="Riwayat Pelunasan" bodyClass="p-0">
              <table className="w-full text-sm">
                <tbody>
                  {payments.flatMap((p) => p.allocations.filter((a) => a.invoiceId === view.id).map((a) => (
                    <tr key={p.id} className="border-t first:border-0"><td className="p-2">{fmtDate(p.date)}</td><td className="p-2 font-mono text-xs">{p.no}</td><td className="p-2">Pembayaran ({p.method})</td><td className="p-2 text-right">{fmtIDR(a.amount)}</td></tr>
                  )))}
                  {returs.filter((r) => r.invoiceId === view.id).map((r) => (
                    <tr key={r.id} className="border-t"><td className="p-2">{fmtDate(r.date)}</td><td className="p-2 font-mono text-xs">{r.no}</td><td className="p-2">Retur: {r.reason}</td><td className="p-2 text-right">{fmtIDR(r.amount)}</td></tr>
                  ))}
                  {view.clearedAt && <tr className="border-t bg-emerald-50"><td className="p-2">{fmtDate(view.clearedAt)}</td><td className="p-2 font-mono text-xs">{view.clearingNo}</td><td className="p-2" colSpan={2}>AR Cleared</td></tr>}
                </tbody>
              </table>
            </Card>
          </div>
        )}
      </Modal>
      {node}
    </div>
  );
}
