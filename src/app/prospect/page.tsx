"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FileText, Handshake, LayoutGrid, List, Pencil, Plus, Trash2 } from "lucide-react";
import clsx from "clsx";
import { Button, DataTable, Field, IconButton, Input, Modal, NumberInput, PageHeader, Select, Textarea, toast, useConfirm } from "@/components/ui";
import { StatusBadge } from "@/components/status";
import { Flow } from "@/components/Flow";
import { useLookup, useStore } from "@/lib/store";
import { useStaggerIn } from "@/lib/anim";
import type { Deal, DealStage } from "@/lib/types";
import { fmtCompact, fmtDate, fmtIDR, nextNo, todayISO, uid } from "@/lib/format";

const STAGES: { key: DealStage; label: string; color: string }[] = [
  { key: "lead", label: "Lead", color: "bg-slate-400" },
  { key: "qualified", label: "Qualified", color: "bg-sky-500" },
  { key: "negotiation", label: "Negosiasi", color: "bg-violet-500" },
  { key: "won", label: "Won / Deal", color: "bg-emerald-500" },
  { key: "lost", label: "Lost", color: "bg-rose-500" },
];

export default function ProspectPage() {
  const [mode, setMode] = useState<"board" | "list">("board");
  const ref = useStaggerIn<HTMLDivElement>([mode]);
  const router = useRouter();
  const { deals, quotations, customers, upsert, remove, patch } = useStore();
  const lk = useLookup();
  const [edit, setEdit] = useState<Deal | null>(null);
  const { ask, node } = useConfirm();
  const custOpts = customers.filter((c) => c.status === "active" || c.status === "pending").map((c) => ({ value: c.id, label: `${c.code} - ${c.name}${c.status === "pending" ? " (pending)" : ""}` }));

  const blank = (): Deal => ({ id: uid(), no: nextNo("PRS", deals), customerId: custOpts[0]?.value ?? "", title: "", estValue: 0, stage: "lead", date: todayISO(), owner: "", note: "" });

  const card = (d: Deal) => {
    const hasQ = quotations.some((q) => q.dealId === d.id);
    return (
      <div key={d.id} data-anim className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition hover:shadow-md">
        <div className="flex items-start justify-between gap-2">
          <span className="font-mono text-[10px] text-slate-400">{d.no}</span>
          <IconButton icon={Pencil} title="Ubah" onClick={() => setEdit({ ...d })} />
        </div>
        <div className="-mt-1 text-sm font-semibold text-slate-800">{d.title}</div>
        <div className="mt-0.5 text-xs text-slate-500">{lk.customer.get(d.customerId)?.name}</div>
        <div className="mt-2 flex items-center justify-between text-xs">
          <span className="font-bold text-brand-700">{fmtCompact(d.estValue)}</span>
          <span className="text-slate-400">{d.owner}</span>
        </div>
        <div className="mt-2 flex flex-wrap gap-1">
          <Select className="!h-7 min-w-[7rem] flex-1 !py-0 text-xs" value={d.stage} options={STAGES.map((s) => ({ value: s.key, label: s.label }))}
            onChange={(e) => { patch("deals", d.id, { stage: e.target.value as DealStage }); toast("Stage diperbarui"); }} />
          {(d.stage === "negotiation" || d.stage === "qualified" || d.stage === "won") && !hasQ && (
            <Button size="sm" variant="secondary" icon={FileText} onClick={() => router.push(`/penawaran?deal=${d.id}`)}>Penawaran</Button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div ref={ref}>
      <PageHeader icon={Handshake} title="Prospect" description="Pipeline prospek penjualan hingga deal disepakati"
        actions={<>
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <IconButton icon={LayoutGrid} title="Board" tone={mode === "board" ? "brand" : "slate"} onClick={() => setMode("board")} />
            <IconButton icon={List} title="List" tone={mode === "list" ? "brand" : "slate"} onClick={() => setMode("list")} />
          </div>
          <Button icon={Plus} onClick={() => setEdit(blank())}>Prospect Baru</Button>
        </>} />
      <Flow active="/prospect" />
      {mode === "board" ? (
        <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-5">
          {STAGES.map((s) => {
            const list = deals.filter((d) => d.stage === s.key);
            return (
              <div key={s.key} data-anim className="rounded-xl bg-slate-100/70 p-3">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-slate-600">
                    <span className={clsx("h-2 w-2 rounded-full", s.color)} />{s.label}
                    <span className="rounded-full bg-white px-1.5 text-[10px]">{list.length}</span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">{fmtCompact(list.reduce((a, d) => a + d.estValue, 0))}</span>
                </div>
                <div className="space-y-2">{list.map(card)}</div>
              </div>
            );
          })}
        </div>
      ) : (
        <DataTable rows={[...deals].reverse()} search={(d) => `${d.no} ${d.title} ${lk.customer.get(d.customerId)?.name}`}
          columns={[
            { key: "no", header: "No. Prospect", render: (d) => <span className="font-mono text-xs">{d.no}</span> },
            { key: "date", header: "Tanggal", render: (d) => fmtDate(d.date) },
            { key: "c", header: "Customer", render: (d) => lk.customer.get(d.customerId)?.name },
            { key: "t", header: "Judul", render: (d) => d.title },
            { key: "v", header: "Estimasi Nilai", align: "right", render: (d) => fmtIDR(d.estValue) },
            { key: "s", header: "Stage", render: (d) => <StatusBadge status={d.stage} /> },
            { key: "a", header: "", align: "right", render: (d) => (
              <div className="flex justify-end">
                <IconButton icon={Pencil} title="Ubah" onClick={() => setEdit({ ...d })} />
                <IconButton icon={Trash2} title="Hapus" tone="rose" onClick={async () => {
                  if (quotations.some((q) => q.dealId === d.id)) return toast("Prospect sudah memiliki penawaran", "error");
                  if (await ask("Hapus prospect?", d.title, { tone: "danger" })) remove("deals", d.id);
                }} />
              </div>
            ) },
          ]} />
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title="Prospect"
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Batal</Button><Button onClick={() => {
          if (!edit?.title || !edit.customerId) return toast("Customer & judul wajib diisi", "error");
          upsert("deals", edit); toast("Deal tersimpan"); setEdit(null);
        }}>Simpan</Button></>}>
        {edit && (
          <div className="grid grid-cols-2 gap-4">
            <Field label="No. Prospect"><Input value={edit.no} disabled /></Field>
            <Field label="Tanggal"><Input type="date" value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} /></Field>
            <Field label="Customer" required className="col-span-2" hint="Customer harus terdaftar di master data (status aktif / pending)">
              <Select value={edit.customerId} options={custOpts} placeholder="Pilih customer" onChange={(e) => setEdit({ ...edit, customerId: e.target.value })} />
            </Field>
            <Field label="Judul Peluang" required className="col-span-2"><Input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></Field>
            <Field label="Estimasi Nilai Kontrak (Rp)"><NumberInput value={edit.estValue} onChange={(v) => setEdit({ ...edit, estValue: v })} /></Field>
            <Field label="Stage"><Select value={edit.stage} options={STAGES.map((s) => ({ value: s.key, label: s.label }))} onChange={(e) => setEdit({ ...edit, stage: e.target.value as DealStage })} /></Field>
            <Field label="Sales / Owner"><Input value={edit.owner} onChange={(e) => setEdit({ ...edit, owner: e.target.value })} /></Field>
            <Field label="Catatan" className="col-span-2"><Textarea rows={2} value={edit.note} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></Field>
          </div>
        )}
      </Modal>
      {node}
    </div>
  );
}
