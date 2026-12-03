"use client";
import { useState } from "react";
import { Layers, Pencil, Plus, Trash2 } from "lucide-react";
import { Button, DataTable, Field, IconButton, Input, Modal, PageHeader, Textarea, toast, useConfirm } from "@/components/ui";
import { useInvoiceViews, useStore } from "@/lib/store";
import { useStaggerIn } from "@/lib/anim";
import type { Segment } from "@/lib/types";
import { fmtIDR, uid } from "@/lib/format";

const blank = (): Segment => ({ id: uid(), code: "", name: "", description: "", color: "#4f46e5" });

export default function SegmentPage() {
  const ref = useStaggerIn<HTMLDivElement>();
  const { segments, customers, contracts, upsert, remove } = useStore();
  const views = useInvoiceViews();
  const [edit, setEdit] = useState<Segment | null>(null);
  const { ask, node } = useConfirm();

  const save = () => {
    if (!edit) return;
    if (!edit.code || !edit.name) return toast("Kode dan nama wajib diisi", "error");
    upsert("segments", edit);
    toast("Segmen tersimpan");
    setEdit(null);
  };

  return (
    <div ref={ref}>
      <PageHeader
        icon={Layers}
        title="Segmen / Bisnis Area"
        description="Pengelompokan customer & kontrak untuk analisa piutang per bisnis area"
        actions={<Button icon={Plus} onClick={() => setEdit(blank())}>Tambah Segmen</Button>}
      />
      <DataTable
        rows={segments}
        search={(s) => s.code + s.name}
        columns={[
          { key: "code", header: "Kode", render: (s) => (
            <span className="inline-flex items-center gap-2 font-semibold">
              <span className="h-3 w-3 rounded" style={{ background: s.color }} />
              {s.code}
            </span>
          ) },
          { key: "name", header: "Nama", render: (s) => (
            <div><div className="font-medium text-slate-800">{s.name}</div><div className="text-xs text-slate-500">{s.description}</div></div>
          ) },
          { key: "cus", header: "Customer", align: "right", render: (s) => customers.filter((c) => c.segmentId === s.id).length },
          { key: "ctr", header: "Kontrak Aktif", align: "right", render: (s) => contracts.filter((c) => c.segmentId === s.id && c.status === "active").length },
          { key: "ar", header: "Outstanding AR", align: "right", render: (s) => fmtIDR(views.filter((v) => v.segmentId === s.id).reduce((a, v) => a + v.outstanding, 0)) },
          { key: "act", header: "", align: "right", render: (s) => (
            <div className="flex justify-end">
              <IconButton icon={Pencil} title="Ubah" onClick={() => setEdit({ ...s })} />
              <IconButton icon={Trash2} title="Hapus" tone="rose" onClick={async () => {
                if (customers.some((c) => c.segmentId === s.id)) return toast("Segmen masih dipakai customer", "error");
                if (await ask("Hapus segmen?", `Segmen ${s.name} akan dihapus.`, { tone: "danger" })) { remove("segments", s.id); toast("Segmen dihapus"); }
              }} />
            </div>
          ) },
        ]}
      />
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit && segments.some((s) => s.id === edit.id) ? "Ubah Segmen" : "Tambah Segmen"} size="sm"
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Batal</Button><Button onClick={save}>Simpan</Button></>}>
        {edit && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <Field label="Kode" required><Input value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value.toUpperCase() })} maxLength={5} /></Field>
              <Field label="Warna" className="col-span-2"><Input type="color" value={edit.color} onChange={(e) => setEdit({ ...edit, color: e.target.value })} className="h-[38px] p-1" /></Field>
            </div>
            <Field label="Nama Segmen" required><Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label="Deskripsi"><Textarea rows={2} value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></Field>
          </div>
        )}
      </Modal>
      {node}
    </div>
  );
}
