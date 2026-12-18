"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CopyPlus, Calculator, CheckCircle2, Eye, FileText, Handshake, LayoutGrid, List, Pencil, Plus, Trash2, XCircle } from "lucide-react";
import clsx from "clsx";
import { Badge, Button, Card, DataTable, Field, IconButton, Input, KV, Modal, NumberInput, PageHeader, Select, Textarea, toast, useConfirm } from "@/components/ui";
import { StatusBadge } from "@/components/status";
import { Flow } from "@/components/Flow";
import { useLookup, useStore } from "@/lib/store";
import { typeGroups, typeForKind } from "@/lib/options";
import { modelsFor } from "@/lib/unitModels";
import { ModelInput } from "@/components/ModelInput";
import { GENDER_LABEL, GENDER_OPTIONS, KIND_LABEL, KIND_ORDER, KIND_OPTIONS, durationUnit, itemsSummary } from "@/lib/kinds";
import { useStaggerIn } from "@/lib/anim";
import type { Deal, DealStage, Gender, ItemKind, ProspectItem } from "@/lib/types";
import { fmtCompact, fmtDate, fmtIDR, nextNo, todayISO, uid } from "@/lib/format";

const COLUMNS: { key: DealStage | "closed"; label: string; color: string; stages: DealStage[] }[] = [
  { key: "submitted", label: "Pengajuan / Review", color: "bg-amber-500", stages: ["submitted"] },
  { key: "confirmed", label: "Confirmed - Cost Structure", color: "bg-slate-500", stages: ["confirmed"] },
  { key: "quoted", label: "Penawaran", color: "bg-violet-500", stages: ["quoted"] },
  { key: "won", label: "Won / Deal", color: "bg-emerald-500", stages: ["won"] },
  { key: "closed", label: "Rejected / Lost / Batal", color: "bg-rose-500", stages: ["rejected", "lost", "cancelled"] },
];

const blankItem = (kind: ItemKind = "unit"): ProspectItem => ({
  id: uid(), kind, unitType: typeForKind(kind), brand: "", qty: 1, duration: kind === "daily" ? 7 : 12, location: "", note: "", needDate: "", gender: kind === "driver" ? "any" : undefined,
});

export default function ProspectPage() {
  const [mode, setMode] = useState<"board" | "list">("board");
  const ref = useStaggerIn<HTMLDivElement>([mode]);
  const router = useRouter();
  const { deals, quotations, costStructures, customers, upsert, remove, patch } = useStore();
  const lk = useLookup();
  const [edit, setEdit] = useState<Deal | null>(null);
  const [view, setView] = useState<Deal | null>(null);
  const { ask, node } = useConfirm();
  const custOpts = customers.filter((c) => c.status === "active" || c.status === "pending").map((c) => ({ value: c.id, label: `${c.code} - ${c.name}${c.status === "pending" ? " (pending)" : ""}` }));

  const blank = (): Deal => ({
    id: uid(), no: nextNo("PRS", deals), customerId: custOpts[0]?.value ?? "", title: "", estValue: 0, stage: "submitted",
    date: todayISO(), owner: "", note: "", items: [blankItem()], history: [],
  });

  const costed = (d: Deal) => d.items.filter((it) => costStructures.some((c) => c.dealId === d.id && c.itemId === it.id)).length;
  const hasQuote = (d: Deal) => quotations.some((q) => q.dealId === d.id);

  const review = async (d: Deal, ok: boolean) => {
    const res = await ask(ok ? "Confirm pengajuan" : "Reject pengajuan",
      <>Pengajuan <b>{d.no}</b> dari <b>{lk.customer.get(d.customerId)?.name}</b> akan di-{ok ? "confirm dan dilanjutkan ke pembuatan Cost Structure" : "reject"}.</>,
      { tone: ok ? "success" : "danger", withReason: !ok });
    if (!res) return;
    const note = ok ? "Kebutuhan dapat dipenuhi" : res;
    patch("deals", d.id, {
      stage: ok ? "confirmed" : "rejected", reviewNote: note, reviewedAt: todayISO(),
      history: [...d.history, { date: todayISO(), action: ok ? "Confirmed" : "Rejected", note }],
    });
    toast(ok ? "Pengajuan di-confirm. Lanjutkan pembuatan Cost Structure" : "Pengajuan di-reject");
    setView(null);
  };

  const save = () => {
    if (!edit) return;
    if (!edit.customerId) return toast("Customer wajib diisi", "error");
    if (!edit.items.length) return toast("Tambahkan minimal satu kebutuhan", "error");
    if (edit.items.some((i) => i.qty <= 0 || i.duration <= 0)) return toast("Qty dan durasi harus > 0", "error");
    if (edit.items.some((i) => !i.needDate)) return toast("Tanggal kebutuhan wajib diisi di setiap baris", "error");
    const exists = deals.some((d) => d.id === edit.id);
    const d = { ...edit, title: edit.title.trim() || itemsSummary(edit.items) };
    upsert("deals", exists ? d : { ...d, history: [{ date: edit.date, action: "Pengajuan kebutuhan customer" }] });
    toast(exists ? "Prospect diperbarui" : "Pengajuan kebutuhan tersimpan, menunggu review");
    setEdit(null);
  };

  const summary = (d: Deal) => d.items.map((it) => `${it.qty}× ${it.unitType}${it.kind === "daily" ? ` (${it.duration} hari)` : ""}`).join(", ");

  const actions = (d: Deal, compact = false) => {
    const n = costed(d);
    return (
      <div className={clsx("flex flex-wrap gap-1", compact ? "" : "justify-end")}>
        {d.stage === "submitted" && <>
          <Button size="sm" variant="success" icon={CheckCircle2} onClick={() => review(d, true)}>Confirm</Button>
          <Button size="sm" variant="secondary" icon={XCircle} onClick={() => review(d, false)}>Reject</Button>
        </>}
        {d.stage === "confirmed" && <>
          <Button size="sm" variant="secondary" icon={Calculator} onClick={() => router.push(`/cost-structure?p=${d.id}`)}>Cost Structure {n}/{d.items.length}</Button>
          {!hasQuote(d) && <Button size="sm" icon={FileText} disabled={n < d.items.length} title={n < d.items.length ? "Lengkapi cost structure semua item" : ""} onClick={() => router.push(`/penawaran?deal=${d.id}`)}>Penawaran</Button>}
        </>}
      </div>
    );
  };

  const card = (d: Deal) => (
    <div key={d.id} data-anim className="rounded-md border border-slate-200 bg-white p-3 transition hover:border-slate-300">
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-[10px] text-slate-400">{d.no}</span>
        <div className="-mr-1 -mt-1 flex">
          <IconButton icon={Eye} title="Detail" onClick={() => setView(d)} />
          {d.stage === "submitted" && <IconButton icon={Pencil} title="Ubah" onClick={() => setEdit(structuredClone(d))} />}
        </div>
      </div>
      <div className="-mt-1 text-sm font-semibold text-slate-800">{d.title}</div>
      <div className="mt-0.5 text-xs text-slate-500">{lk.customer.get(d.customerId)?.name}</div>
      <div className="mt-2 flex flex-wrap gap-1">
        {KIND_ORDER.map((k) => {
          const q = d.items.filter((i) => i.kind === k).reduce((s, i) => s + i.qty, 0);
          return q ? <Badge key={k} tone={k === "unit" ? "brand" : k === "driver" ? "violet" : "amber"}>{KIND_LABEL[k]} {q}</Badge> : null;
        })}
      </div>
      <div className="mt-2 flex items-center justify-between text-xs">
        <span className="font-semibold text-brand-700">{fmtCompact(d.estValue)}</span>
        <span className="text-slate-400">{d.owner}</span>
      </div>
      {d.stage === "rejected" && d.reviewNote && <div className="mt-2 rounded bg-rose-50 px-2 py-1 text-[11px] text-rose-700">{d.reviewNote}</div>}
      <div className="mt-2">{actions(d, true)}</div>
    </div>
  );

  const setItem = (i: number, p: Partial<ProspectItem>) => edit && setEdit({ ...edit, items: edit.items.map((x, j) => (j === i ? { ...x, ...p } : x)) });

  return (
    <div ref={ref}>
      <PageHeader icon={Handshake} title="Prospect" description="Pengajuan kebutuhan customer (unit, driver, rental harian), review, cost structure hingga penawaran"
        actions={<>
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
            <IconButton icon={LayoutGrid} title="Board" tone={mode === "board" ? "brand" : "slate"} onClick={() => setMode("board")} />
            <IconButton icon={List} title="List" tone={mode === "list" ? "brand" : "slate"} onClick={() => setMode("list")} />
          </div>
          <Button icon={Plus} onClick={() => setEdit(blank())}>Pengajuan Baru</Button>
        </>} />
      <Flow active="/prospect" />
      {mode === "board" ? (
        <div className="grid gap-4 md:grid-cols-3 xl:grid-cols-5">
          {COLUMNS.map((col) => {
            const list = deals.filter((d) => col.stages.includes(d.stage)).reverse();
            return (
              <div key={col.key} data-anim className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <span className={clsx("h-2 w-2 shrink-0 rounded-full", col.color)} />{col.label}
                    <span className="font-normal text-slate-400">{list.length}</span>
                  </div>
                  <span className="shrink-0 text-[11px] font-semibold text-slate-500">{fmtCompact(list.reduce((a, d) => a + d.estValue, 0))}</span>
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
            { key: "c", header: "Customer", render: (d) => <div><div className="font-medium">{lk.customer.get(d.customerId)?.name}</div><div className="text-xs text-slate-500">{d.title}</div></div> },
            { key: "i", header: "Kebutuhan", render: (d) => <span className="text-xs">{summary(d)}</span> },
            { key: "v", header: "Estimasi Nilai", align: "right", render: (d) => fmtIDR(d.estValue) },
            { key: "s", header: "Status", render: (d) => <StatusBadge status={d.stage} /> },
            { key: "a", header: "", align: "right", render: (d) => (
              <div className="flex items-center justify-end gap-1">
                {actions(d)}
                <IconButton icon={Eye} title="Detail" onClick={() => setView(d)} />
                {d.stage === "submitted" && <IconButton icon={Pencil} title="Ubah" onClick={() => setEdit(structuredClone(d))} />}
                <IconButton icon={Trash2} title="Hapus" tone="rose" onClick={async () => {
                  if (hasQuote(d)) return toast("Prospect sudah memiliki penawaran", "error");
                  if (await ask("Hapus prospect?", d.title, { tone: "danger" })) {
                    costStructures.filter((c) => c.dealId === d.id).forEach((c) => remove("costStructures", c.id));
                    remove("deals", d.id);
                  }
                }} />
              </div>
            ) },
          ]} />
      )}

      <Modal open={!!edit} onClose={() => setEdit(null)} size="full" title={edit && deals.some((d) => d.id === edit.id) ? "Ubah Pengajuan" : "Pengajuan Kebutuhan Customer"}
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Batal</Button><Button onClick={save}>Simpan Pengajuan</Button></>}>
        {edit && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Field label="No. Prospect"><Input value={edit.no} disabled /></Field>
              <Field label="Tanggal Pengajuan"><Input type="date" value={edit.date} onChange={(e) => setEdit({ ...edit, date: e.target.value })} /></Field>
              <Field label="Customer" required className="col-span-2" hint="Customer harus terdaftar di master data (status aktif / pending)">
                <Select value={edit.customerId} options={custOpts} placeholder="Pilih customer" onChange={(e) => setEdit({ ...edit, customerId: e.target.value })} />
              </Field>
              <Field label="Judul Kebutuhan" className="col-span-2" hint="Opsional, otomatis dari daftar kebutuhan bila kosong"><Input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} placeholder="mis. Armada distribusi Jabodetabek" /></Field>
              <Field label="Sales / PIC"><Input value={edit.owner} onChange={(e) => setEdit({ ...edit, owner: e.target.value })} /></Field>
              <Field label="Estimasi Nilai (Rp)" hint="Opsional, untuk pipeline"><NumberInput value={edit.estValue} onChange={(v) => setEdit({ ...edit, estValue: v })} /></Field>
            </div>
            <div className="rounded-lg border border-slate-200">
              <div className="border-b border-slate-100 px-3 py-2 text-xs font-semibold uppercase text-slate-500">Kebutuhan Customer</div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1200px] text-sm">
                  <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                    <tr><th className="p-2 text-left">Jenis</th><th className="p-2 text-left">Tipe</th><th className="p-2 text-left">Merk / Model (preferensi)</th><th className="p-2 text-left">Jenis Kelamin</th><th className="w-20 p-2 text-right">Qty</th><th className="p-2 text-left">Tanggal Kebutuhan</th><th className="w-28 p-2 text-right">Durasi</th><th className="p-2 text-left">Lokasi</th><th /></tr>
                  </thead>
                  <tbody>
                    {edit.items.map((it, i) => (
                      <tr key={it.id} className="border-t border-slate-100">
                        <td className="min-w-[14.5rem] p-1.5"><Select value={it.kind} options={KIND_OPTIONS} onChange={(e) => {
                          const kind = e.target.value as ItemKind;
                          const unitType = typeForKind(kind, it.unitType);
                          setItem(i, { kind, unitType, gender: kind === "driver" ? it.gender ?? "any" : undefined, brand: unitType !== it.unitType && modelsFor(it.unitType).includes(it.brand) ? "" : it.brand, duration: kind === "daily" ? 7 : it.kind === "daily" ? 12 : it.duration });
                        }} /></td>
                        <td className="min-w-[12rem] p-1.5">{<Select value={it.unitType} groups={typeGroups(it.kind, it.unitType)} onChange={(e) => setItem(i, { unitType: e.target.value, brand: modelsFor(it.unitType).includes(it.brand) ? "" : it.brand })} />}</td>
                        <td className="min-w-[11rem] p-1.5">{it.kind === "driver" ? <Input value={it.brand} placeholder="mis. SIM B1, 3 thn" onChange={(e) => setItem(i, { brand: e.target.value })} /> : <ModelInput type={it.unitType} value={it.brand} onChange={(v) => setItem(i, { brand: v })} />}</td>
                        <td className="min-w-[9.5rem] p-1.5">{it.kind === "driver" ? <Select value={it.gender ?? "any"} options={GENDER_OPTIONS} onChange={(e) => setItem(i, { gender: e.target.value as Gender })} /> : <div className="px-3 text-slate-300">-</div>}</td>
                        <td className="w-20 min-w-[4.5rem] p-1.5"><NumberInput value={it.qty} onChange={(v) => setItem(i, { qty: v })} /></td>
                        <td className="min-w-[9.5rem] p-1.5"><Input type="date" value={it.needDate ?? ""} onChange={(e) => setItem(i, { needDate: e.target.value })} /></td>
                        <td className="min-w-[6.5rem] p-1.5"><div className="flex items-center gap-1"><NumberInput value={it.duration} onChange={(v) => setItem(i, { duration: v })} /><span className="text-xs text-slate-500">{durationUnit(it.kind)}</span></div></td>
                        <td className="min-w-[9rem] p-1.5"><Input value={it.location} onChange={(e) => setItem(i, { location: e.target.value })} /></td>
                        <td className="whitespace-nowrap pr-1"><IconButton icon={CopyPlus} title="Tambah baris dengan tanggal kebutuhan berbeda" onClick={() => setEdit({ ...edit, items: [...edit.items.slice(0, i + 1), { ...it, id: uid(), needDate: "" }, ...edit.items.slice(i + 1)] })} /><IconButton icon={Trash2} title="Hapus" tone="rose" onClick={() => setEdit({ ...edit, items: edit.items.filter((_, j) => j !== i) })} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap gap-2 border-t border-slate-100 p-2">
                {KIND_ORDER.map((k) => (
                  <Button key={k} size="sm" variant="secondary" icon={Plus} onClick={() => setEdit({ ...edit, items: [...edit.items, blankItem(k)] })}>{KIND_LABEL[k]}</Button>
                ))}
              </div>
            </div>
            <Field label="Catatan"><Textarea rows={2} value={edit.note} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></Field>
          </div>
        )}
      </Modal>

      <Modal open={!!view} onClose={() => setView(null)} size="lg" title={`Prospect ${view?.no ?? ""}`}
        footer={view && <div className="flex w-full items-center justify-between"><StatusBadge status={view.stage} />{actions(view)}</div>}>
        {view && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <KV label="Customer">{lk.customer.get(view.customerId)?.name}</KV>
              <KV label="Judul">{view.title}</KV>
              <KV label="Tanggal Pengajuan">{fmtDate(view.date)}</KV>
              <KV label="Sales / PIC">{view.owner || "-"}</KV>
            </div>
            <Card title="Kebutuhan Customer" bodyClass="p-0">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="p-2 text-left">Jenis</th><th className="p-2 text-left">Tipe / Spesifikasi</th><th className="p-2 text-right">Qty</th><th className="p-2 text-left">Tgl Kebutuhan</th><th className="p-2 text-right">Durasi</th><th className="p-2 text-left">Lokasi</th><th className="p-2 text-center">Cost Str.</th></tr></thead>
                <tbody>{view.items.map((it) => {
                  const has = costStructures.some((c) => c.dealId === view.id && c.itemId === it.id);
                  return (
                    <tr key={it.id} className="border-t border-slate-100">
                      <td className="p-2"><Badge tone={it.kind === "unit" ? "brand" : it.kind === "driver" ? "violet" : "amber"}>{KIND_LABEL[it.kind]}</Badge></td>
                      <td className="p-2">{it.unitType}<div className="text-xs text-slate-500">{[it.brand, it.kind === "driver" && it.gender ? GENDER_LABEL[it.gender] : ""].filter(Boolean).join(" · ")}</div></td>
                      <td className="p-2 text-right">{it.qty}</td>
                    <td className="p-2 whitespace-nowrap">{it.needDate ? fmtDate(it.needDate) : "-"}</td>
                      <td className="p-2 text-right">{it.duration} {durationUnit(it.kind)}</td>
                      <td className="p-2 text-xs">{it.location || "-"}</td>
                      <td className="p-2 text-center">{has ? <CheckCircle2 className="mx-auto h-4 w-4 text-emerald-600" /> : <span className="text-slate-300">-</span>}</td>
                    </tr>
                  );
                })}</tbody>
              </table>
            </Card>
            {view.reviewNote && <div className={clsx("rounded-lg p-3 text-sm", view.stage === "rejected" ? "bg-rose-50 text-rose-800" : "bg-emerald-50 text-emerald-800")}><b>Hasil review ({fmtDate(view.reviewedAt)}):</b> {view.reviewNote}</div>}
            <Card title="Riwayat" bodyClass="p-0">
              <ol className="relative ml-5 border-l border-slate-200 py-3">
                {view.history.map((h, i) => (
                  <li key={i} className="mb-3 ml-4">
                    <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-brand-500" />
                    <div className="text-sm font-medium text-slate-800">{h.action}</div>
                    <div className="text-xs text-slate-500">{fmtDate(h.date)}{h.note ? ` — ${h.note}` : ""}</div>
                  </li>
                ))}
              </ol>
            </Card>
          </div>
        )}
      </Modal>
      {node}
    </div>
  );
}
