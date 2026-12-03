"use client";
import { useState } from "react";
import { Pencil, Plus, Trash2, UserRound, UserCheck, UserX, AlertTriangle } from "lucide-react";
import { Badge, Button, DataTable, Field, IconButton, Input, Modal, NumberInput, PageHeader, Select, Stat, toast, useConfirm } from "@/components/ui";
import { StatusBadge } from "@/components/status";
import { useLookup, useStore } from "@/lib/store";
import { useStaggerIn } from "@/lib/anim";
import type { Driver } from "@/lib/types";
import { addMonths, daysBetween, fmtDate, fmtIDR, fmtNum, todayISO, uid } from "@/lib/format";

export default function DriverPage() {
  const ref = useStaggerIn<HTMLDivElement>();
  const { drivers, upsert, remove, patch } = useStore();
  const lk = useLookup();
  const [edit, setEdit] = useState<Driver | null>(null);
  const { ask, node } = useConfirm();
  const blank = (): Driver => ({ id: uid(), code: `DRV-${String(drivers.length + 1).padStart(3, "0")}`, name: "", nik: "", licenseType: "A Umum", licenseExpiry: addMonths(todayISO(), 12), phone: "", status: "available", monthlyRate: 6_500_000 });
  const expiring = drivers.filter((d) => daysBetween(todayISO(), d.licenseExpiry) <= 60).length;

  return (
    <div ref={ref}>
      <PageHeader icon={UserRound} title="Master Driver" description="Data pengemudi, SIM & penugasan ke kontrak"
        actions={<Button icon={Plus} onClick={() => setEdit(blank())}>Tambah Driver</Button>} />
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={UserRound} label="Total Driver" value={drivers.length} format={fmtNum} />
        <Stat icon={UserCheck} label="Tersedia" value={drivers.filter((d) => d.status === "available").length} format={fmtNum} tone="emerald" />
        <Stat icon={UserCheck} label="Bertugas" value={drivers.filter((d) => d.status === "assigned").length} format={fmtNum} tone="sky" />
        <Stat icon={AlertTriangle} label="SIM < 60 hari" value={expiring} format={fmtNum} tone="rose" />
      </div>
      <DataTable rows={drivers} search={(d) => `${d.code} ${d.name} ${d.nik}`}
        columns={[
          { key: "code", header: "Kode", render: (d) => <span className="font-mono text-xs font-semibold">{d.code}</span> },
          { key: "name", header: "Nama", render: (d) => <div><div className="font-medium">{d.name}</div><div className="text-xs text-slate-500">{d.phone}</div></div> },
          { key: "sim", header: "SIM", render: (d) => {
            const left = daysBetween(todayISO(), d.licenseExpiry);
            return <div><div>{d.licenseType}</div><div className="text-xs">{left <= 60 ? <Badge tone="rose">Exp {fmtDate(d.licenseExpiry)}</Badge> : <span className="text-slate-500">Exp {fmtDate(d.licenseExpiry)}</span>}</div></div>;
          } },
          { key: "rate", header: "Biaya / Bulan", align: "right", render: (d) => fmtIDR(d.monthlyRate) },
          { key: "as", header: "Penugasan", render: (d) => {
            const k = d.contractId ? lk.contract.get(d.contractId) : undefined;
            return k ? <div className="text-xs"><div className="font-semibold">{lk.unit.get(d.unitId ?? "")?.plate}</div><div className="text-slate-500">{lk.customer.get(k.customerId)?.name}</div></div> : <span className="text-slate-400">-</span>;
          } },
          { key: "st", header: "Status", render: (d) => <StatusBadge status={d.status} /> },
          { key: "act", header: "", align: "right", render: (d) => (
            <div className="flex justify-end">
              {d.status !== "assigned" && <IconButton icon={d.status === "inactive" ? UserCheck : UserX} title={d.status === "inactive" ? "Aktifkan" : "Non-aktifkan"} tone="amber"
                onClick={() => { patch("drivers", d.id, { status: d.status === "inactive" ? "available" : "inactive" }); toast("Status driver diperbarui"); }} />}
              <IconButton icon={Pencil} title="Ubah" onClick={() => setEdit({ ...d })} />
              <IconButton icon={Trash2} title="Hapus" tone="rose" disabled={d.status === "assigned"} onClick={async () => {
                if (await ask("Hapus driver?", `Driver ${d.name} akan dihapus.`, { tone: "danger" })) { remove("drivers", d.id); toast("Driver dihapus"); }
              }} />
            </div>
          ) },
        ]} />
      <Modal open={!!edit} onClose={() => setEdit(null)} title="Data Driver"
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Batal</Button><Button onClick={() => {
          if (!edit?.name) return toast("Nama wajib diisi", "error");
          upsert("drivers", edit); toast("Driver tersimpan"); setEdit(null);
        }}>Simpan</Button></>}>
        {edit && (
          <div className="grid grid-cols-2 gap-4">
            <Field label="Kode"><Input value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value })} /></Field>
            <Field label="Nama" required><Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label="NIK"><Input value={edit.nik} onChange={(e) => setEdit({ ...edit, nik: e.target.value })} /></Field>
            <Field label="Telepon"><Input value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></Field>
            <Field label="Jenis SIM"><Select value={edit.licenseType} options={["A Umum", "B1 Umum", "B2 Umum"].map((x) => ({ value: x, label: x }))} onChange={(e) => setEdit({ ...edit, licenseType: e.target.value })} /></Field>
            <Field label="Masa Berlaku SIM"><Input type="date" value={edit.licenseExpiry} onChange={(e) => setEdit({ ...edit, licenseExpiry: e.target.value })} /></Field>
            <Field label="Biaya Driver / Bulan (Rp)"><NumberInput value={edit.monthlyRate} onChange={(v) => setEdit({ ...edit, monthlyRate: v })} /></Field>
          </div>
        )}
      </Modal>
      {node}
    </div>
  );
}
