"use client";
import { useState } from "react";
import { Ban, CheckCircle2, Eye, Pencil, Plus, ShieldCheck, Store, XCircle } from "lucide-react";
import { Badge, Button, Card, DataTable, Field, IconButton, Input, KV, Modal, PageHeader, Select, Tabs, Textarea, toast, useConfirm } from "@/components/ui";
import { StatusBadge } from "@/components/status";
import { useStore } from "@/lib/store";
import { useAuth } from "@/lib/auth";
import { VENDOR_CATEGORY, VENDOR_CATEGORY_OPTIONS, nextCode } from "@/lib/vendors";
import { useStaggerIn } from "@/lib/anim";
import type { CustomerStatus, Vendor } from "@/lib/types";
import { fmtDate, fmtIDR, todayISO, uid } from "@/lib/format";

export default function VendorPage() {
  const ref = useStaggerIn<HTMLDivElement>();
  const { vendors, otherCosts, upsert, patch } = useStore();
  const users = useAuth((s) => s.users);
  const [tab, setTab] = useState<"all" | CustomerStatus>("all");
  const [edit, setEdit] = useState<Vendor | null>(null);
  const [view, setView] = useState<Vendor | null>(null);
  const { ask, node } = useConfirm();

  const blank = (): Vendor => ({
    id: uid(), code: nextCode("VEN", vendors), name: "", category: "unit", npwp: "", address: "", city: "", pic: "", phone: "", email: "",
    bankAccount: "", status: "pending", createdAt: todayISO(), history: [{ date: todayISO(), action: "Dibuat", note: "Input oleh staf internal" }],
  });
  const rows = (tab === "all" ? vendors : vendors.filter((v) => v.status === tab)).slice().reverse();
  const count = (s: CustomerStatus) => vendors.filter((v) => v.status === s).length;
  const account = (v: Vendor) => users.find((u) => u.vendorId === v.id);
  const jobValue = (v: Vendor) => otherCosts.filter((o) => o.vendorId === v.id).reduce((s, o) => s + o.amount, 0);

  const changeStatus = async (v: Vendor, status: CustomerStatus, action: string, needReason: boolean) => {
    const res = await ask(`${action} vendor`, <>Vendor <b>{v.name}</b> akan di-{action.toLowerCase()}.</>, {
      tone: status === "active" ? "success" : status === "blocked" ? "warning" : "danger", withReason: needReason,
    });
    if (!res) return;
    const reason = needReason ? (res as string) : undefined;
    patch("vendors", v.id, { status, statusReason: reason, history: [...v.history, { date: todayISO(), action, note: reason }] });
    toast(`Vendor ${action.toLowerCase()}`);
    setView(null);
  };

  const save = () => {
    if (!edit) return;
    if (!edit.name.trim() || !edit.pic.trim()) return toast("Nama vendor & PIC wajib diisi", "error");
    const exists = vendors.some((v) => v.id === edit.id);
    upsert("vendors", exists ? { ...edit, history: [...edit.history, { date: todayISO(), action: "Diubah" }] } : edit);
    toast(exists ? "Vendor diperbarui" : "Vendor dibuat, menunggu approval");
    setEdit(null);
  };

  const actions = (v: Vendor) => (
    <div className="flex justify-end">
      <IconButton icon={Eye} title="Detail" onClick={() => setView(v)} />
      <IconButton icon={Pencil} title="Ubah" onClick={() => setEdit({ ...v })} />
      {v.status === "pending" && <>
        <IconButton icon={CheckCircle2} title="Approve" tone="emerald" onClick={() => changeStatus(v, "active", "Disetujui", false)} />
        <IconButton icon={XCircle} title="Reject" tone="rose" onClick={() => changeStatus(v, "rejected", "Ditolak", true)} />
      </>}
      {v.status === "active" && <IconButton icon={Ban} title="Block" tone="amber" onClick={() => changeStatus(v, "blocked", "Diblokir", true)} />}
      {(v.status === "blocked" || v.status === "rejected") && (
        <IconButton icon={ShieldCheck} title={v.status === "blocked" ? "Unblock" : "Ajukan ulang"} tone="emerald"
          onClick={() => changeStatus(v, v.status === "blocked" ? "active" : "pending", v.status === "blocked" ? "Unblock" : "Diajukan Ulang", false)} />
      )}
    </div>
  );

  return (
    <div ref={ref}>
      <PageHeader icon={Store} title="Master Data Vendor" description="Verifikasi vendor yang mendaftar online, approval, reject & block"
        actions={<Button icon={Plus} onClick={() => setEdit(blank())}>Vendor Baru</Button>} />
      <DataTable rows={rows} search={(v) => `${v.code} ${v.name} ${v.city} ${v.npwp}`}
        toolbar={<Tabs value={tab} onChange={setTab} tabs={[
          { value: "all", label: "Semua", count: vendors.length },
          { value: "pending", label: "Pending", count: count("pending") },
          { value: "active", label: "Aktif", count: count("active") },
          { value: "blocked", label: "Blocked", count: count("blocked") },
          { value: "rejected", label: "Rejected", count: count("rejected") },
        ]} />}
        columns={[
          { key: "code", header: "Kode", render: (v) => <span className="font-mono text-xs font-semibold text-slate-600">{v.code}</span> },
          { key: "name", header: "Vendor", render: (v) => (
            <div><div className="font-medium text-slate-800">{v.name}</div><div className="text-xs text-slate-500">{v.city || "-"} &middot; NPWP {v.npwp || "-"}</div></div>
          ) },
          { key: "cat", header: "Kategori", render: (v) => <span className="text-xs">{VENDOR_CATEGORY[v.category]}</span> },
          { key: "pic", header: "PIC", render: (v) => <div className="text-xs"><div className="font-medium text-slate-700">{v.pic}</div><div className="text-slate-500">{v.phone}</div></div> },
          { key: "acc", header: "Akun Portal", render: (v) => account(v) ? <Badge tone="sky">{account(v)?.email}</Badge> : <span className="text-xs text-slate-400">-</span> },
          { key: "job", header: "Nilai Pekerjaan", align: "right", render: (v) => fmtIDR(jobValue(v)) },
          { key: "s", header: "Status", render: (v) => <StatusBadge status={v.status} /> },
          { key: "a", header: "", align: "right", render: actions },
        ]} />

      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit && vendors.some((v) => v.id === edit.id) ? "Ubah Vendor" : "Vendor Baru"}
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Batal</Button><Button onClick={save}>Simpan</Button></>}>
        {edit && (
          <div className="grid grid-cols-2 gap-4">
            <Field label="Kode"><Input value={edit.code} disabled /></Field>
            <Field label="Kategori" required><Select value={edit.category} options={VENDOR_CATEGORY_OPTIONS} onChange={(e) => setEdit({ ...edit, category: e.target.value as Vendor["category"] })} /></Field>
            <Field label="Nama Vendor" required className="col-span-2"><Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label="NPWP"><Input value={edit.npwp} onChange={(e) => setEdit({ ...edit, npwp: e.target.value })} /></Field>
            <Field label="Kota"><Input value={edit.city} onChange={(e) => setEdit({ ...edit, city: e.target.value })} /></Field>
            <Field label="Alamat" className="col-span-2"><Textarea rows={2} value={edit.address} onChange={(e) => setEdit({ ...edit, address: e.target.value })} /></Field>
            <Field label="Nama PIC" required><Input value={edit.pic} onChange={(e) => setEdit({ ...edit, pic: e.target.value })} /></Field>
            <Field label="No. HP"><Input value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></Field>
            <Field label="Email"><Input type="email" value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} /></Field>
            <Field label="Rekening Bank"><Input value={edit.bankAccount} onChange={(e) => setEdit({ ...edit, bankAccount: e.target.value })} /></Field>
          </div>
        )}
      </Modal>

      <Modal open={!!view} onClose={() => setView(null)} size="lg" title={view?.name ?? ""}
        footer={view && <div className="flex w-full items-center justify-between"><StatusBadge status={view.status} />{actions(view)}</div>}>
        {view && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <KV label="Kode">{view.code}</KV>
              <KV label="Kategori">{VENDOR_CATEGORY[view.category]}</KV>
              <KV label="NPWP">{view.npwp || "-"}</KV>
              <KV label="PIC">{view.pic}</KV>
              <KV label="Telepon">{view.phone || "-"}</KV>
              <KV label="Email">{view.email || "-"}</KV>
              <KV label="Rekening Bank">{view.bankAccount || "-"}</KV>
              <KV label="Akun Portal">{account(view)?.email ?? "Belum ada"}</KV>
              <KV label="Terdaftar">{fmtDate(view.createdAt)}</KV>
              <div className="col-span-2 sm:col-span-3"><KV label="Alamat">{[view.address, view.city].filter(Boolean).join(", ") || "-"}</KV></div>
            </div>
            {view.statusReason && view.status !== "active" && <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800"><b>Keterangan:</b> {view.statusReason}</div>}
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
