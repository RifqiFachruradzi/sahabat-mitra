"use client";
import { useState } from "react";
import { CheckCircle2, Plus, Trash2, Undo2 } from "lucide-react";
import { Button, DataTable, Field, IconButton, Input, Modal, NumberInput, PageHeader, Select, Textarea, toast, useConfirm } from "@/components/ui";
import { StatusBadge } from "@/components/status";
import { Flow } from "@/components/Flow";
import { useInvoiceViews, useLookup, useStore } from "@/lib/store";
import { useStaggerIn } from "@/lib/anim";
import type { Retur } from "@/lib/types";
import { fmtDate, fmtIDR, nextNo, todayISO, uid } from "@/lib/format";

const REASONS = ["Unit breakdown - potongan hari tidak beroperasi", "Kelebihan tagih (qty/harga)", "Unit ditarik lebih awal", "Koreksi PPN", "Lainnya"];

export default function ReturPage() {
  const ref = useStaggerIn<HTMLDivElement>();
  const { returs, upsert, patch, remove } = useStore();
  const views = useInvoiceViews();
  const lk = useLookup();
  const [edit, setEdit] = useState<Retur | null>(null);
  const { ask, node } = useConfirm();
  const openInv = views.filter((v) => v.status === "posted" && v.outstanding > 0);
  const inv = edit ? views.find((v) => v.id === edit.invoiceId) : undefined;

  return (
    <div ref={ref}>
      <PageHeader icon={Undo2} title="Retur / Credit Note" description="Pengurangan tagihan atas invoice yang telah diposting"
        actions={<Button icon={Plus} onClick={() => setEdit({ id: uid(), no: nextNo("RET", returs), invoiceId: "", customerId: "", date: todayISO(), amount: 0, reason: REASONS[0], status: "draft" })}>Retur Baru</Button>} />
      <Flow active="/retur" />
      <DataTable rows={[...returs].reverse()} search={(r) => `${r.no} ${lk.customer.get(r.customerId)?.name}`}
        columns={[
          { key: "no", header: "No. Retur", render: (r) => <span className="font-mono text-xs font-semibold">{r.no}</span> },
          { key: "d", header: "Tanggal", render: (r) => fmtDate(r.date) },
          { key: "c", header: "Customer", render: (r) => lk.customer.get(r.customerId)?.name },
          { key: "i", header: "Invoice", render: (r) => <span className="font-mono text-xs">{views.find((v) => v.id === r.invoiceId)?.no}</span> },
          { key: "r", header: "Alasan", render: (r) => <span className="text-xs">{r.reason}</span> },
          { key: "a", header: "Nilai (incl. PPN)", align: "right", render: (r) => fmtIDR(r.amount) },
          { key: "s", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
          { key: "x", header: "", align: "right", render: (r) => r.status === "draft" && (
            <div className="flex justify-end">
              <IconButton icon={CheckCircle2} title="Approve" tone="emerald" onClick={async () => {
                const v = views.find((x) => x.id === r.invoiceId);
                if (!v || r.amount > v.outstanding) return toast("Nilai retur melebihi sisa piutang invoice", "error");
                if (await ask("Approve retur?", `Piutang invoice ${v.no} berkurang ${fmtIDR(r.amount)}.`, { tone: "success" })) { patch("returs", r.id, { status: "approved" }); toast("Retur disetujui"); }
              }} />
              <IconButton icon={Trash2} title="Hapus" tone="rose" onClick={() => remove("returs", r.id)} />
            </div>
          ) },
        ]} />
      <Modal open={!!edit} onClose={() => setEdit(null)} title="Retur / Credit Note"
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Batal</Button><Button onClick={() => {
          if (!edit || !inv) return toast("Pilih invoice", "error");
          if (edit.amount <= 0 || edit.amount > inv.outstanding) return toast("Nilai retur harus > 0 dan ≤ sisa piutang", "error");
          upsert("returs", edit); toast("Retur tersimpan (draft)"); setEdit(null);
        }}>Simpan</Button></>}>
        {edit && (
          <div className="grid grid-cols-2 gap-4">
            <Field label="No. Retur"><Input value={edit.no} disabled /></Field>
            <Field label="Tanggal"><Input type="date" value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} /></Field>
            <Field label="Invoice" required className="col-span-2">
              <Select value={edit.invoiceId} placeholder="Pilih invoice outstanding" onChange={(e) => {
                const v = views.find((x) => x.id === e.target.value);
                setEdit({ ...edit, invoiceId: e.target.value, customerId: v?.customerId ?? "" });
              }} options={openInv.map((v) => ({ value: v.id, label: `${v.no} - ${lk.customer.get(v.customerId)?.name} (sisa ${fmtIDR(v.outstanding)})` }))} />
            </Field>
            {inv && <div className="col-span-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">Total invoice {fmtIDR(inv.total)} &middot; Sisa piutang <b>{fmtIDR(inv.outstanding)}</b></div>}
            <Field label="Alasan" className="col-span-2"><Select value={REASONS.includes(edit.reason) ? edit.reason : "Lainnya"} options={REASONS.map((r) => ({ value: r, label: r }))} onChange={(e) => setEdit({ ...edit, reason: e.target.value })} /></Field>
            {edit.reason === "Lainnya" || !REASONS.includes(edit.reason) ? <Field label="Keterangan" className="col-span-2"><Textarea rows={2} onChange={(e) => setEdit({ ...edit, reason: e.target.value || "Lainnya" })} /></Field> : null}
            <Field label="Nilai Retur incl. PPN (Rp)" required className="col-span-2"><NumberInput value={edit.amount} onChange={(v) => setEdit({ ...edit, amount: v })} /></Field>
          </div>
        )}
      </Modal>
      {node}
    </div>
  );
}
