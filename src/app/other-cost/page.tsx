"use client";
import { useState } from "react";
import { Pencil, Plus, Trash2, Wallet, Receipt, Clock } from "lucide-react";
import { Badge, Button, DataTable, Field, IconButton, Input, Modal, NumberInput, PageHeader, Select, Stat, Tabs, Textarea, toast } from "@/components/ui";
import { useLookup, useStore } from "@/lib/store";
import { useOptions } from "@/lib/options";
import { useStaggerIn } from "@/lib/anim";
import type { OtherCost } from "@/lib/types";
import { fmtCompact, fmtDate, fmtIDR, nextNo, todayISO, uid } from "@/lib/format";

const CATS = ["Tol & Parkir", "BBM", "Mobilisasi Unit", "Overtime Driver", "Penggantian Ban", "Cuci Unit", "Lainnya"];

export default function OtherCostPage() {
  const ref = useStaggerIn<HTMLDivElement>();
  const { otherCosts, invoices, vendors, upsert, remove } = useStore();
  const vendorOpts = vendors.filter((v) => v.status === "active").map((v) => ({ value: v.id, label: `${v.code} - ${v.name}` }));
  const lk = useLookup();
  const opt = useOptions();
  const [tab, setTab] = useState<"all" | "unbilled" | "billed" | "internal">("all");
  const [edit, setEdit] = useState<OtherCost | null>(null);
  const blank = (): OtherCost => ({ id: uid(), no: nextNo("OC", otherCosts), contractId: opt.activeContracts[0]?.value ?? "", date: todayISO(), category: CATS[0], description: "", amount: 0, billable: true });

  const unbilled = otherCosts.filter((o) => o.billable && !o.invoiceId);
  const rows = [...otherCosts].reverse().filter((o) =>
    tab === "all" ? true : tab === "unbilled" ? o.billable && !o.invoiceId : tab === "billed" ? !!o.invoiceId : !o.billable);

  return (
    <div ref={ref}>
      <PageHeader icon={Wallet} title="Other Cost" description="Biaya operasional tambahan (reimbursable / internal) per kontrak"
        actions={<Button icon={Plus} onClick={() => setEdit(blank())}>Catat Biaya</Button>} />
      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat icon={Clock} label="Belum Ditagih" value={unbilled.reduce((s, o) => s + o.amount, 0)} format={fmtCompact} tone="amber" hint={`${unbilled.length} transaksi siap ditagihkan di Invoice`} />
        <Stat icon={Receipt} label="Sudah Ditagih" value={otherCosts.filter((o) => o.invoiceId).reduce((s, o) => s + o.amount, 0)} format={fmtCompact} tone="emerald" />
        <Stat icon={Wallet} label="Biaya Internal" value={otherCosts.filter((o) => !o.billable).reduce((s, o) => s + o.amount, 0)} format={fmtCompact} tone="violet" />
      </div>
      <DataTable rows={rows} search={(o) => `${o.no} ${o.category} ${o.description}`}
        toolbar={<Tabs value={tab} onChange={setTab} tabs={[{ value: "all", label: "Semua" }, { value: "unbilled", label: "Belum Ditagih", count: unbilled.length }, { value: "billed", label: "Sudah Ditagih" }, { value: "internal", label: "Internal" }]} />}
        columns={[
          { key: "no", header: "No.", render: (o) => <span className="font-mono text-xs">{o.no}</span> },
          { key: "d", header: "Tanggal", render: (o) => fmtDate(o.date) },
          { key: "k", header: "Kontrak / Customer", render: (o) => { const k = lk.contract.get(o.contractId); return <div><div className="text-xs font-semibold">{k?.no}</div><div className="text-xs text-slate-500">{lk.customer.get(k?.customerId ?? "")?.name}</div></div>; } },
          { key: "c", header: "Kategori", render: (o) => <div><div>{o.category}</div><div className="text-xs text-slate-500">{o.description}</div></div> },
          { key: "v", header: "Vendor", render: (o) => <span className="text-xs">{o.vendorId ? lk.vendor.get(o.vendorId)?.name ?? "-" : "-"}</span> },
          { key: "a", header: "Jumlah", align: "right", render: (o) => fmtIDR(o.amount) },
          { key: "s", header: "Status", render: (o) => !o.billable ? <Badge>Internal</Badge> : o.invoiceId ? <Badge tone="emerald">{invoices.find((i) => i.id === o.invoiceId)?.no}</Badge> : <Badge tone="amber">Belum ditagih</Badge> },
          { key: "x", header: "", align: "right", render: (o) => !o.invoiceId && (
            <div className="flex justify-end">
              <IconButton icon={Pencil} title="Ubah" onClick={() => setEdit({ ...o })} />
              <IconButton icon={Trash2} title="Hapus" tone="rose" onClick={() => { remove("otherCosts", o.id); toast("Dihapus"); }} />
            </div>
          ) },
        ]} />
      <Modal open={!!edit} onClose={() => setEdit(null)} title="Other Cost"
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Batal</Button><Button onClick={() => {
          if (!edit?.contractId || edit.amount <= 0) return toast("Kontrak & jumlah wajib diisi", "error");
          upsert("otherCosts", edit); toast("Biaya tersimpan"); setEdit(null);
        }}>Simpan</Button></>}>
        {edit && (
          <div className="grid grid-cols-2 gap-4">
            <Field label="No."><Input value={edit.no} disabled /></Field>
            <Field label="Tanggal"><Input type="date" value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} /></Field>
            <Field label="Kontrak" required className="col-span-2"><Select value={edit.contractId} options={opt.activeContracts} onChange={(e) => setEdit({ ...edit, contractId: e.target.value })} /></Field>
            <Field label="Kategori"><Select value={edit.category} options={CATS.map((c) => ({ value: c, label: c }))} onChange={(e) => setEdit({ ...edit, category: e.target.value })} /></Field>
            <Field label="Jumlah (Rp)" required><NumberInput value={edit.amount} onChange={(v) => setEdit({ ...edit, amount: v })} /></Field>
            <Field label="Vendor / Pelaksana" className="col-span-2" hint="Opsional. Pekerjaan tampil di portal vendor terkait (hanya vendor aktif).">
              <Select value={edit.vendorId ?? ""} placeholder="Tanpa vendor" options={vendorOpts} onChange={(e) => setEdit({ ...edit, vendorId: e.target.value || undefined })} />
            </Field>
            <Field label="Keterangan" className="col-span-2"><Textarea rows={2} value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
            <label className="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-600" checked={edit.billable} onChange={(e) => setEdit({ ...edit, billable: e.target.checked })} />Ditagihkan ke customer (reimbursable)</label>
          </div>
        )}
      </Modal>
    </div>
  );
}
