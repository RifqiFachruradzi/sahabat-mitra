"use client";
import { useState } from "react";
import { Ban, CopyPlus, ClipboardList, Eye, Pencil, Plus, Trash2 } from "lucide-react";
import clsx from "clsx";
import { Badge, Button, Card, DataTable, Field, IconButton, Input, KV, Modal, useConfirm, NumberInput, PageHeader, Select, Textarea, toast } from "@/components/ui";
import { StatusBadge } from "@/components/status";
import { AccountStatus, MissingEntity } from "@/components/AccountStatus";
import { useStore } from "@/lib/store";
import { useMyCustomer } from "@/lib/portal";
import { typeGroups, typeForKind } from "@/lib/options";
import { modelsFor } from "@/lib/unitModels";
import { ModelInput } from "@/components/ModelInput";
import { GENDER_LABEL, GENDER_OPTIONS, KIND_LABEL, KIND_ORDER, KIND_OPTIONS, durationUnit, itemsSummary } from "@/lib/kinds";
import { useStaggerIn } from "@/lib/anim";
import type { Deal, Gender, ItemKind, ProspectItem } from "@/lib/types";
import { fmtDate, nextNo, todayISO, uid } from "@/lib/format";

const blankItem = (kind: ItemKind = "unit"): ProspectItem => ({
  id: uid(), kind, unitType: typeForKind(kind), brand: "", qty: 1, duration: kind === "daily" ? 7 : 12, location: "", note: "", needDate: "", gender: kind === "driver" ? "any" : undefined,
});

/** Status yang ditampilkan ke pelanggan (tahapan internal disederhanakan) */
const STAGE_TEXT: Record<Deal["stage"], string> = {
  submitted: "Sedang direview",
  confirmed: "Disetujui, penawaran sedang disiapkan",
  quoted: "Penawaran dikirim, menunggu keputusan Anda",
  won: "Penawaran diterima",
  lost: "Penawaran ditolak",
  rejected: "Pengajuan ditolak",
  cancelled: "Dibatalkan oleh Anda",
};

export default function PortalPengajuan() {
  const ref = useStaggerIn<HTMLDivElement>();
  const me = useMyCustomer();
  const { deals, quotations, upsert, patch, remove } = useStore();
  const { ask, node } = useConfirm();
  const [edit, setEdit] = useState<Deal | null>(null);
  const [view, setView] = useState<Deal | null>(null);
  if (!me) return <MissingEntity what="pelanggan" />;
  const mine = deals.filter((d) => d.customerId === me.id).reverse();
  const canSubmit = me.status === "active";

  const blank = (): Deal => ({
    id: uid(), no: nextNo("PRS", deals), customerId: me.id, title: "", estValue: 0, stage: "submitted",
    date: todayISO(), owner: "Portal Pelanggan", note: "", items: [blankItem()], history: [],
  });
  const setItem = (i: number, p: Partial<ProspectItem>) => edit && setEdit({ ...edit, items: edit.items.map((x, j) => (j === i ? { ...x, ...p } : x)) });

  const save = () => {
    if (!edit) return;
    if (!edit.items.length) return toast("Tambahkan minimal satu kebutuhan", "error");
    if (edit.items.some((i) => i.qty <= 0 || i.duration <= 0)) return toast("Qty dan durasi harus lebih dari 0", "error");
    if (edit.items.some((i) => !i.needDate)) return toast("Tanggal kebutuhan wajib diisi di setiap baris", "error");
    const exists = deals.find((d) => d.id === edit.id);
    if (exists) {
      if (exists.stage !== "submitted") return toast("Pengajuan sudah diproses dan tidak dapat diubah", "error");
      upsert("deals", { ...edit, title: itemsSummary(edit.items), history: [...exists.history, { date: todayISO(), action: "Pengajuan diubah customer", note: "Diubah melalui portal pelanggan" }] });
      toast("Perubahan pengajuan tersimpan");
    } else {
      upsert("deals", { ...edit, title: itemsSummary(edit.items), no: nextNo("PRS", deals), date: todayISO(), history: [{ date: todayISO(), action: "Pengajuan kebutuhan customer", note: "Diajukan melalui portal pelanggan" }] });
      toast("Pengajuan terkirim dan akan direview tim kami");
    }
    setEdit(null);
  };

  const summary = (d: Deal) => itemsSummary(d.items);

  const del = async (d: Deal) => {
    if (!(await ask("Hapus pengajuan?", <>Pengajuan <b>{d.no}</b> belum diproses dan akan dihapus permanen.</>, { tone: "danger" }))) return;
    remove("deals", d.id);
    toast("Pengajuan dihapus");
    setView(null);
  };
  const cancel = async (d: Deal) => {
    const reason = await ask("Batalkan pengajuan?", <>Pengajuan <b>{d.no}</b> sedang diproses tim kami. Mohon sebutkan alasan pembatalan.</>, { tone: "danger", withReason: true });
    if (!reason) return;
    quotations.filter((q) => q.dealId === d.id && (q.status === "sent" || q.status === "draft"))
      .forEach((q) => patch("quotations", q.id, { status: "rejected", note: `${q.note}\nDibatalkan customer: ${reason}`.trim() }));
    patch("deals", d.id, { stage: "cancelled", history: [...d.history, { date: todayISO(), action: "Dibatalkan customer", note: reason }] });
    toast("Pengajuan dibatalkan");
    setView(null);
  };
  const actions = (d: Deal) => (
    <div className="flex justify-end gap-0.5" onClick={(e) => e.stopPropagation()}>
      <IconButton icon={Eye} title="Detail" onClick={() => setView(d)} />
      {d.stage === "submitted" && <IconButton icon={Pencil} title="Edit" onClick={() => setEdit(structuredClone(d))} />}
      {d.stage === "submitted" && <IconButton icon={Trash2} title="Hapus" tone="rose" onClick={() => del(d)} />}
      {(d.stage === "confirmed" || d.stage === "quoted") && <IconButton icon={Ban} title="Batalkan" tone="rose" onClick={() => cancel(d)} />}
    </div>
  );

  return (
    <div ref={ref}>
      <PageHeader icon={ClipboardList} title="Pengajuan Kebutuhan" description="Ajukan kebutuhan sewa unit, jasa driver atau rental harian"
        actions={<Button icon={Plus} disabled={!canSubmit} title={canSubmit ? "" : "Akun harus terverifikasi"} onClick={() => setEdit(blank())}>Pengajuan Baru</Button>} />
      {!canSubmit && <AccountStatus status={me.status} reason={me.statusReason} />}
      <DataTable rows={mine} search={(d) => `${d.no} ${summary(d)}`} empty="Belum ada pengajuan" onRowClick={setView}
        columns={[
          { key: "no", header: "No. Pengajuan", render: (d) => <span className="font-mono text-xs">{d.no}</span> },
          { key: "date", header: "Tanggal", render: (d) => fmtDate(d.date) },
          { key: "t", header: "Kebutuhan", render: (d) => <div className="font-medium">{summary(d)}</div> },
          { key: "s", header: "Status", render: (d) => <div><StatusBadge status={d.stage} /><div className="mt-0.5 text-[11px] text-slate-500">{STAGE_TEXT[d.stage]}</div></div> },
          { key: "a", header: "", align: "right", render: actions },
        ]} />

      <Modal open={!!edit} onClose={() => setEdit(null)} size="full" title={edit && deals.some((d) => d.id === edit.id) ? `Edit Pengajuan ${edit.no}` : "Pengajuan Penawaran"}
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Batal</Button><Button onClick={save}>{edit && deals.some((d) => d.id === edit.id) ? "Simpan Perubahan" : "Kirim Pengajuan"}</Button></>}>
        {edit && (
          <div className="space-y-4">
            <div className="rounded-lg border border-slate-200">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1200px] text-sm">
                  <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                    <tr><th className="p-2 text-left">Jenis</th><th className="p-2 text-left">Tipe</th><th className="p-2 text-left">Merk / Spesifikasi</th><th className="p-2 text-left">Jenis Kelamin</th><th className="w-20 p-2 text-right">Qty</th><th className="p-2 text-left">Tanggal Kebutuhan</th><th className="w-28 p-2 text-right">Durasi</th><th className="p-2 text-left">Lokasi</th><th /></tr>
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
            <Field label="Catatan untuk tim kami"><Textarea rows={2} value={edit.note} onChange={(e) => setEdit({ ...edit, note: e.target.value })} placeholder="mis. jadwal mulai, kebutuhan khusus" /></Field>
          </div>
        )}
      </Modal>

      <Modal open={!!view} onClose={() => setView(null)} size="lg" title={`Pengajuan ${view?.no ?? ""}`}
        footer={view && (view.stage === "submitted" || view.stage === "confirmed" || view.stage === "quoted") ? <>
          {view.stage === "submitted" && <Button variant="danger" icon={Trash2} onClick={() => del(view)}>Hapus</Button>}
          {view.stage !== "submitted" && <Button variant="danger" icon={Ban} onClick={() => cancel(view)}>Batalkan Pengajuan</Button>}
          {view.stage === "submitted" && <Button icon={Pencil} onClick={() => { setEdit(structuredClone(view)); setView(null); }}>Edit</Button>}
        </> : undefined}>
        {view && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4">
              <KV label="Tanggal">{fmtDate(view.date)}</KV>
              <KV label="Status"><StatusBadge status={view.stage} /></KV>
            </div>
            <Card title="Kebutuhan" bodyClass="p-0">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="p-2 text-left">Jenis</th><th className="p-2 text-left">Tipe / Spesifikasi</th><th className="p-2 text-right">Qty</th><th className="p-2 text-left">Tgl Kebutuhan</th><th className="p-2 text-right">Durasi</th><th className="p-2 text-left">Lokasi</th></tr></thead>
                <tbody>{view.items.map((it) => (
                  <tr key={it.id} className="border-t border-slate-100">
                    <td className="p-2"><Badge tone={it.kind === "unit" ? "brand" : it.kind === "driver" ? "violet" : "amber"}>{KIND_LABEL[it.kind]}</Badge></td>
                    <td className="p-2">{it.unitType}<div className="text-xs text-slate-500">{[it.brand, it.kind === "driver" && it.gender ? GENDER_LABEL[it.gender] : ""].filter(Boolean).join(" · ")}</div></td>
                    <td className="p-2 text-right">{it.qty}</td>
                    <td className="p-2 whitespace-nowrap">{it.needDate ? fmtDate(it.needDate) : "-"}</td>
                    <td className="p-2 text-right">{it.duration} {durationUnit(it.kind)}</td>
                    <td className="p-2 text-xs">{it.location || "-"}</td>
                  </tr>
                ))}</tbody>
              </table>
            </Card>
            {view.stage === "rejected" && view.reviewNote && <div className={clsx("rounded-lg bg-rose-50 p-3 text-sm text-rose-800")}><b>Alasan:</b> {view.reviewNote}</div>}
            <Card title="Riwayat" bodyClass="p-0">
              <ol className="relative ml-5 border-l border-slate-200 py-3">
                {view.history.map((h, i) => (
                  <li key={i} className="mb-3 ml-4">
                    <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-brand-500" />
                    <div className="text-sm font-medium text-slate-800">{h.action}</div>
                    <div className="text-xs text-slate-500">{fmtDate(h.date)}</div>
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
