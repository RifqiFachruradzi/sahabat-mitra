"use client";
import { useState } from "react";
import { CarFront, Pencil, Plus, Trash2, Wrench, CheckCircle2 } from "lucide-react";
import { Button, DataTable, Field, IconButton, Input, Modal, NumberInput, PageHeader, Select, Stat, Tabs, toast, useConfirm } from "@/components/ui";
import { StatusBadge } from "@/components/status";
import { useLookup, useStore } from "@/lib/store";
import { UNIT_TYPES } from "@/lib/options";
import { useStaggerIn } from "@/lib/anim";
import type { Unit, UnitStatus } from "@/lib/types";
import { fmtIDR, fmtNum, uid } from "@/lib/format";

const blank = (): Unit => ({ id: uid(), plate: "", type: UNIT_TYPES[0], brand: "", model: "", year: new Date().getFullYear(), status: "available", bookValue: 0 });

export default function UnitPage() {
  const ref = useStaggerIn<HTMLDivElement>();
  const { units, upsert, remove, patch } = useStore();
  const lk = useLookup();
  const [tab, setTab] = useState<"all" | UnitStatus>("all");
  const [edit, setEdit] = useState<Unit | null>(null);
  const { ask, node } = useConfirm();
  const c = (s: UnitStatus) => units.filter((u) => u.status === s).length;

  return (
    <div ref={ref}>
      <PageHeader icon={CarFront} title="Master Unit" description="Daftar armada kendaraan & status utilisasi"
        actions={<Button icon={Plus} onClick={() => setEdit(blank())}>Tambah Unit</Button>} />
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={CarFront} label="Total Unit" value={units.length} format={fmtNum} />
        <Stat icon={CheckCircle2} label="Tersedia" value={c("available")} format={fmtNum} tone="emerald" />
        <Stat icon={CarFront} label="Deployed" value={c("deployed")} format={fmtNum} tone="sky" hint={`Utilisasi ${units.length ? ((c("deployed") / units.length) * 100).toFixed(0) : 0}%`} />
        <Stat icon={Wrench} label="Maintenance" value={c("maintenance")} format={fmtNum} tone="amber" />
      </div>
      <DataTable rows={tab === "all" ? units : units.filter((u) => u.status === tab)} search={(u) => `${u.plate} ${u.type} ${u.brand} ${u.model}`}
        toolbar={<Tabs value={tab} onChange={setTab} tabs={[{ value: "all", label: "Semua" }, { value: "available", label: "Tersedia" }, { value: "deployed", label: "Deployed" }, { value: "maintenance", label: "Maintenance" }]} />}
        columns={[
          { key: "plate", header: "No. Polisi", render: (u) => <span className="rounded border border-slate-300 bg-slate-50 px-2 py-0.5 font-mono text-xs font-semibold">{u.plate}</span> },
          { key: "type", header: "Tipe", render: (u) => u.type },
          { key: "model", header: "Merk / Model", render: (u) => `${u.brand} ${u.model} (${u.year})` },
          { key: "bv", header: "Nilai Buku", align: "right", render: (u) => fmtIDR(u.bookValue) },
          { key: "ctr", header: "Kontrak / Customer", render: (u) => {
            const k = u.contractId ? lk.contract.get(u.contractId) : undefined;
            return k ? <div><div className="text-xs font-semibold">{k.no}</div><div className="text-xs text-slate-500">{lk.customer.get(k.customerId)?.name}</div></div> : <span className="text-slate-400">-</span>;
          } },
          { key: "st", header: "Status", render: (u) => <StatusBadge status={u.status} /> },
          { key: "act", header: "", align: "right", render: (u) => (
            <div className="flex justify-end">
              {u.status !== "deployed" && (
                <IconButton icon={Wrench} title={u.status === "maintenance" ? "Selesai maintenance" : "Set maintenance"} tone="amber"
                  onClick={() => { patch("units", u.id, { status: u.status === "maintenance" ? "available" : "maintenance" }); toast("Status unit diperbarui"); }} />
              )}
              <IconButton icon={Pencil} title="Ubah" onClick={() => setEdit({ ...u })} />
              <IconButton icon={Trash2} title="Hapus" tone="rose" disabled={u.status === "deployed"} onClick={async () => {
                if (await ask("Hapus unit?", `Unit ${u.plate} akan dihapus.`, { tone: "danger" })) { remove("units", u.id); toast("Unit dihapus"); }
              }} />
            </div>
          ) },
        ]} />
      <Modal open={!!edit} onClose={() => setEdit(null)} title="Data Unit"
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Batal</Button><Button onClick={() => {
          if (!edit?.plate) return toast("No. polisi wajib diisi", "error");
          upsert("units", edit); toast("Unit tersimpan"); setEdit(null);
        }}>Simpan</Button></>}>
        {edit && (
          <div className="grid grid-cols-2 gap-4">
            <Field label="No. Polisi" required><Input value={edit.plate} onChange={(e) => setEdit({ ...edit, plate: e.target.value.toUpperCase() })} /></Field>
            <Field label="Tipe"><Select value={edit.type} options={UNIT_TYPES.map((t) => ({ value: t, label: t }))} onChange={(e) => setEdit({ ...edit, type: e.target.value })} /></Field>
            <Field label="Merk"><Input value={edit.brand} onChange={(e) => setEdit({ ...edit, brand: e.target.value })} /></Field>
            <Field label="Model"><Input value={edit.model} onChange={(e) => setEdit({ ...edit, model: e.target.value })} /></Field>
            <Field label="Tahun"><NumberInput value={edit.year} onChange={(v) => setEdit({ ...edit, year: v })} /></Field>
            <Field label="Nilai Buku (Rp)"><NumberInput value={edit.bookValue} onChange={(v) => setEdit({ ...edit, bookValue: v })} /></Field>
          </div>
        )}
      </Modal>
      {node}
    </div>
  );
}
