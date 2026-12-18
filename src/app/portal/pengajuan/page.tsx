"use client";
import { useState } from "react";
import { ClipboardList, Eye, Plus, Trash2 } from "lucide-react";
import clsx from "clsx";
import { Badge, Button, Card, DataTable, Field, IconButton, Input, KV, Modal, NumberInput, PageHeader, Select, Textarea, toast } from "@/components/ui";
import { StatusBadge } from "@/components/status";
import { AccountStatus, MissingEntity } from "@/components/AccountStatus";
import { useStore } from "@/lib/store";
import { useMyCustomer } from "@/lib/portal";
import { typeGroups, typeForKind } from "@/lib/options";
import { modelsFor } from "@/lib/unitModels";
import { ModelInput } from "@/components/ModelInput";
import { KIND_LABEL, KIND_ORDER, KIND_OPTIONS, durationUnit } from "@/lib/kinds";
import { useStaggerIn } from "@/lib/anim";
import type { Deal, ItemKind, ProspectItem } from "@/lib/types";
import { fmtDate, nextNo, todayISO, uid } from "@/lib/format";

const blankItem = (kind: ItemKind = "unit"): ProspectItem => ({
  id: uid(), kind, unitType: typeForKind(kind), brand: "", qty: 1, duration: kind === "daily" ? 7 : 12, location: "", note: "",
});

/** Status yang ditampilkan ke pelanggan (tahapan internal disederhanakan) */
const STAGE_TEXT: Record<Deal["stage"], string> = {
  submitted: "Sedang direview",
  confirmed: "Disetujui, penawaran sedang disiapkan",
  quoted: "Penawaran dikirim, menunggu keputusan Anda",
  won: "Penawaran diterima",
  lost: "Penawaran ditolak",
  rejected: "Pengajuan ditolak",
};

export default function PortalPengajuan() {
  const ref = useStaggerIn<HTMLDivElement>();
  const me = useMyCustomer();
  const { deals, upsert } = useStore();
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
    if (!edit.title.trim()) return toast("Judul kebutuhan wajib diisi", "error");
    if (!edit.items.length) return toast("Tambahkan minimal satu kebutuhan", "error");
    if (edit.items.some((i) => i.qty <= 0 || i.duration <= 0)) return toast("Qty dan durasi harus lebih dari 0", "error");
    upsert("deals", { ...edit, no: nextNo("PRS", deals), date: todayISO(), history: [{ date: todayISO(), action: "Pengajuan kebutuhan customer", note: "Diajukan melalui portal pelanggan" }] });
    toast("Pengajuan terkirim dan akan direview tim kami");
    setEdit(null);
  };

  const summary = (d: Deal) => d.items.map((it) => `${it.qty}× ${it.unitType}${it.kind === "daily" ? ` (${it.duration} hari)` : ""}`).join(", ");

  return (
    <div ref={ref}>
      <PageHeader icon={ClipboardList} title="Pengajuan Kebutuhan" description="Ajukan kebutuhan sewa unit, jasa driver atau rental harian"
        actions={<Button icon={Plus} disabled={!canSubmit} title={canSubmit ? "" : "Akun harus terverifikasi"} onClick={() => setEdit(blank())}>Pengajuan Baru</Button>} />
      {!canSubmit && <AccountStatus status={me.status} reason={me.statusReason} />}
      <DataTable rows={mine} search={(d) => `${d.no} ${d.title}`} empty="Belum ada pengajuan" onRowClick={setView}
        columns={[
          { key: "no", header: "No. Pengajuan", render: (d) => <span className="font-mono text-xs">{d.no}</span> },
          { key: "date", header: "Tanggal", render: (d) => fmtDate(d.date) },
          { key: "t", header: "Kebutuhan", render: (d) => <div><div className="font-medium">{d.title}</div><div className="text-xs text-slate-500">{summary(d)}</div></div> },
          { key: "s", header: "Status", render: (d) => <div><StatusBadge status={d.stage} /><div className="mt-0.5 text-[11px] text-slate-500">{STAGE_TEXT[d.stage]}</div></div> },
          { key: "a", header: "", align: "right", render: (d) => <IconButton icon={Eye} title="Detail" onClick={(e) => { e.stopPropagation(); setView(d); }} /> },
        ]} />

      <Modal open={!!edit} onClose={() => setEdit(null)} size="xl" title="Pengajuan Kebutuhan Baru"
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Batal</Button><Button onClick={save}>Kirim Pengajuan</Button></>}>
        {edit && (
          <div className="space-y-4">
            <Field label="Judul Kebutuhan" required><Input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} placeholder="mis. Armada distribusi Jabodetabek" /></Field>
            <div className="rounded-lg border border-slate-200">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-sm">
                  <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                    <tr><th className="p-2 text-left">Jenis</th><th className="p-2 text-left">Tipe</th><th className="p-2 text-left">Merk / Spesifikasi</th><th className="w-20 p-2 text-right">Qty</th><th className="w-28 p-2 text-right">Durasi</th><th className="p-2 text-left">Lokasi</th><th /></tr>
                  </thead>
                  <tbody>
                    {edit.items.map((it, i) => (
                      <tr key={it.id} className="border-t border-slate-100">
                        <td className="w-56 min-w-[14.5rem] p-1.5"><Select value={it.kind} options={KIND_OPTIONS} onChange={(e) => {
                          const kind = e.target.value as ItemKind;
                          const unitType = typeForKind(kind, it.unitType);
                          setItem(i, { kind, unitType, brand: unitType !== it.unitType && modelsFor(it.unitType).includes(it.brand) ? "" : it.brand, duration: kind === "daily" ? 7 : it.kind === "daily" ? 12 : it.duration });
                        }} /></td>
                        <td className="w-52 min-w-[13rem] p-1.5">{<Select value={it.unitType} groups={typeGroups(it.kind, it.unitType)} onChange={(e) => setItem(i, { unitType: e.target.value, brand: modelsFor(it.unitType).includes(it.brand) ? "" : it.brand })} />}</td>
                        <td className="p-1.5">{it.kind === "driver" ? <Input value={it.brand} placeholder="mis. SIM B1, pengalaman 3 thn" onChange={(e) => setItem(i, { brand: e.target.value })} /> : <ModelInput type={it.unitType} value={it.brand} onChange={(v) => setItem(i, { brand: v })} />}</td>
                        <td className="p-1.5"><NumberInput value={it.qty} onChange={(v) => setItem(i, { qty: v })} /></td>
                        <td className="p-1.5"><div className="flex items-center gap-1"><NumberInput value={it.duration} onChange={(v) => setItem(i, { duration: v })} /><span className="text-xs text-slate-500">{durationUnit(it.kind)}</span></div></td>
                        <td className="p-1.5"><Input value={it.location} onChange={(e) => setItem(i, { location: e.target.value })} /></td>
                        <td><IconButton icon={Trash2} title="Hapus" tone="rose" onClick={() => setEdit({ ...edit, items: edit.items.filter((_, j) => j !== i) })} /></td>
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

      <Modal open={!!view} onClose={() => setView(null)} size="lg" title={`Pengajuan ${view?.no ?? ""}`}>
        {view && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <KV label="Judul">{view.title}</KV>
              <KV label="Tanggal">{fmtDate(view.date)}</KV>
              <KV label="Status"><StatusBadge status={view.stage} /></KV>
            </div>
            <Card title="Kebutuhan" bodyClass="p-0">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="p-2 text-left">Jenis</th><th className="p-2 text-left">Tipe / Spesifikasi</th><th className="p-2 text-right">Qty</th><th className="p-2 text-right">Durasi</th><th className="p-2 text-left">Lokasi</th></tr></thead>
                <tbody>{view.items.map((it) => (
                  <tr key={it.id} className="border-t border-slate-100">
                    <td className="p-2"><Badge tone={it.kind === "unit" ? "brand" : it.kind === "driver" ? "violet" : "amber"}>{KIND_LABEL[it.kind]}</Badge></td>
                    <td className="p-2">{it.unitType}<div className="text-xs text-slate-500">{it.brand}</div></td>
                    <td className="p-2 text-right">{it.qty}</td>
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
    </div>
  );
}
