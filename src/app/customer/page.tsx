"use client";
import { useMemo, useState } from "react";
import { Ban, Building2, CheckCircle2, Eye, Pencil, Plus, ShieldCheck, XCircle } from "lucide-react";
import {
  Button, Card, DataTable, Field, IconButton, Input, KV, Modal, NumberInput, PageHeader, Select, Tabs, Textarea, toast, useConfirm,
} from "@/components/ui";
import { StatusBadge } from "@/components/status";
import { LegalDocs } from "@/components/LegalDocs";
import { useInvoiceViews, useLookup, useStore } from "@/lib/store";
import { useOptions } from "@/lib/options";
import { useStaggerIn } from "@/lib/anim";
import type { Customer, CustomerStatus } from "@/lib/types";
import { fmtDate, fmtIDR, todayISO, uid } from "@/lib/format";

const blank = (n: number, seg: string): Customer => ({
  id: uid(),
  code: `CUS-${String(n).padStart(4, "0")}`,
  name: "", npwp: "", address: "", city: "", pic: "", phone: "", email: "",
  segmentId: seg, termDays: 30, creditLimit: 1_000_000_000,
  status: "pending", createdAt: todayISO(),
  history: [{ date: todayISO(), action: "Dibuat", note: "Input master data customer" }],
});

export default function CustomerPage() {
  const ref = useStaggerIn<HTMLDivElement>();
  const { customers, upsert, patch } = useStore();
  const views = useInvoiceViews();
  const lk = useLookup();
  const opt = useOptions();
  const [tab, setTab] = useState<"all" | CustomerStatus>("all");
  const [edit, setEdit] = useState<Customer | null>(null);
  const [view, setView] = useState<Customer | null>(null);
  const { ask, node } = useConfirm();

  const arBy = useMemo(() => {
    const m = new Map<string, { out: number; overdue: number }>();
    for (const v of views) {
      const r = m.get(v.customerId) ?? { out: 0, overdue: 0 };
      r.out += v.outstanding;
      if (v.daysOverdue > 0) r.overdue += v.outstanding;
      m.set(v.customerId, r);
    }
    return m;
  }, [views]);

  const rows = tab === "all" ? customers : customers.filter((c) => c.status === tab);
  const count = (s: CustomerStatus) => customers.filter((c) => c.status === s).length;

  const changeStatus = async (c: Customer, status: CustomerStatus, action: string, needReason: boolean) => {
    const res = await ask(`${action} customer`, <>Customer <b>{c.name}</b> akan di-{action.toLowerCase()}.</>, {
      tone: status === "active" ? "success" : status === "blocked" ? "warning" : "danger",
      withReason: needReason,
    });
    if (!res) return;
    const reason = needReason ? res : undefined;
    patch("customers", c.id, {
      status,
      statusReason: reason,
      history: [...c.history, { date: todayISO(), action, note: reason }],
    });
    toast(`Customer ${action.toLowerCase()}`);
    setView(null);
  };

  const save = () => {
    if (!edit) return;
    if (!edit.name || !edit.segmentId) return toast("Nama & segmen wajib diisi", "error");
    if (edit.termDays <= 0) return toast("Termin jatuh tempo harus > 0 hari", "error");
    const exists = customers.find((c) => c.id === edit.id);
    upsert("customers", exists ? { ...edit, history: [...edit.history, { date: todayISO(), action: "Diubah" }] } : edit);
    toast(exists ? "Customer diperbarui" : "Customer dibuat, menunggu approval");
    setEdit(null);
  };

  const actions = (c: Customer) => (
    <div className="flex justify-end">
      <IconButton icon={Eye} title="Detail" onClick={() => setView(c)} />
      <IconButton icon={Pencil} title="Ubah" onClick={() => setEdit({ ...c })} />
      {c.status === "pending" && (
        <>
          <IconButton icon={CheckCircle2} title="Approve" tone="emerald" onClick={() => changeStatus(c, "active", "Disetujui", false)} />
          <IconButton icon={XCircle} title="Reject" tone="rose" onClick={() => changeStatus(c, "rejected", "Ditolak", true)} />
        </>
      )}
      {c.status === "active" && <IconButton icon={Ban} title="Block" tone="amber" onClick={() => changeStatus(c, "blocked", "Diblokir", true)} />}
      {(c.status === "blocked" || c.status === "rejected") && (
        <IconButton icon={ShieldCheck} title={c.status === "blocked" ? "Unblock" : "Ajukan ulang"} tone="emerald"
          onClick={() => changeStatus(c, c.status === "blocked" ? "active" : "pending", c.status === "blocked" ? "Unblock" : "Diajukan Ulang", false)} />
      )}
    </div>
  );

  return (
    <div ref={ref}>
      <PageHeader icon={Building2} title="Master Data Customer" description="Input, approval, reject & block customer beserta termin jatuh tempo"
        actions={<Button icon={Plus} onClick={() => setEdit(blank(customers.length + 1, opt.segments[0]?.value ?? ""))}>Customer Baru</Button>} />
      <DataTable
        rows={rows}
        search={(c) => `${c.code} ${c.name} ${c.city} ${c.npwp}`}
        toolbar={<Tabs value={tab} onChange={setTab} tabs={[
          { value: "all", label: "Semua", count: customers.length },
          { value: "pending", label: "Pending", count: count("pending") },
          { value: "active", label: "Aktif", count: count("active") },
          { value: "blocked", label: "Blocked", count: count("blocked") },
          { value: "rejected", label: "Rejected", count: count("rejected") },
        ]} />}
        columns={[
          { key: "code", header: "Kode", render: (c) => <span className="font-mono text-xs font-semibold text-slate-600">{c.code}</span> },
          { key: "name", header: "Customer", render: (c) => (
            <div><div className="font-medium text-slate-800">{c.name}{c.history[0]?.action === "Registrasi online" && <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">Daftar online</span>}</div><div className="text-xs text-slate-500">{c.city} &middot; NPWP {c.npwp || "-"}</div></div>
          ) },
          { key: "seg", header: "Segmen", render: (c) => lk.segment.get(c.segmentId)?.code ?? "-" },
          { key: "term", header: "Jatuh Tempo", align: "right", render: (c) => `${c.termDays} hari` },
          { key: "limit", header: "Credit Limit", align: "right", render: (c) => fmtIDR(c.creditLimit) },
          { key: "ar", header: "Outstanding", align: "right", render: (c) => {
            const a = arBy.get(c.id);
            const pct = a && c.creditLimit > 0 ? (a.out / c.creditLimit) * 100 : 0;
            return (
              <div>
                <div>{fmtIDR(a?.out ?? 0)}</div>
                <div className={pct > 100 ? "text-[11px] text-rose-600" : "text-[11px] text-slate-400"}>{pct.toFixed(0)}% limit</div>
              </div>
            );
          } },
          { key: "st", header: "Status", render: (c) => <StatusBadge status={c.status} /> },
          { key: "act", header: "", align: "right", render: actions },
        ]}
      />

      <Modal open={!!edit} onClose={() => setEdit(null)} size="lg" title={edit && customers.some((c) => c.id === edit.id) ? "Ubah Customer" : "Customer Baru"}
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Batal</Button><Button onClick={save}>Simpan</Button></>}>
        {edit && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Kode Customer"><Input value={edit.code} onChange={(e) => setEdit({ ...edit, code: e.target.value })} /></Field>
            <Field label="Segmen / Bisnis Area" required><Select value={edit.segmentId} options={opt.segments} onChange={(e) => setEdit({ ...edit, segmentId: e.target.value })} /></Field>
            <Field label="Nama Perusahaan" required className="sm:col-span-2"><Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
            <Field label="NPWP"><Input value={edit.npwp} onChange={(e) => setEdit({ ...edit, npwp: e.target.value })} placeholder="00.000.000.0-000.000" /></Field>
            <Field label="Kota"><Input value={edit.city} onChange={(e) => setEdit({ ...edit, city: e.target.value })} /></Field>
            <Field label="No. SIUP / NIB"><Input value={edit.siupNo ?? ""} onChange={(e) => setEdit({ ...edit, siupNo: e.target.value })} /></Field>
            <Field label="No. Akta Pendirian"><Input value={edit.aktaNo ?? ""} onChange={(e) => setEdit({ ...edit, aktaNo: e.target.value })} /></Field>
            <Field label="Tanggal Akta"><Input type="date" value={edit.aktaDate ?? ""} onChange={(e) => setEdit({ ...edit, aktaDate: e.target.value || undefined })} /></Field>
            <div className="hidden sm:block" />
            <Field label="Alamat Sesuai Akta" className="sm:col-span-2"><Textarea rows={2} value={edit.aktaAddress ?? ""} onChange={(e) => setEdit({ ...edit, aktaAddress: e.target.value })} /></Field>
            <Field label="Alamat Domisili" className="sm:col-span-2"><Textarea rows={2} value={edit.address} onChange={(e) => setEdit({ ...edit, address: e.target.value })} /></Field>
            <Field label="PIC Finance"><Input value={edit.pic} onChange={(e) => setEdit({ ...edit, pic: e.target.value })} /></Field>
            <Field label="Telepon"><Input value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></Field>
            <Field label="Email Penagihan"><Input type="email" value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} /></Field>
            <Field label="Termin Jatuh Tempo (hari)" required hint="Digunakan untuk menghitung tanggal jatuh tempo invoice">
              <Select value={String(edit.termDays)} onChange={(e) => setEdit({ ...edit, termDays: Number(e.target.value) })}
                options={[7, 14, 21, 30, 45, 60, 90].map((d) => ({ value: String(d), label: `${d} hari (NET ${d})` }))} />
            </Field>
            <Field label="Credit Limit (Rp)"><NumberInput value={edit.creditLimit} onChange={(v) => setEdit({ ...edit, creditLimit: v })} /></Field>
          </div>
        )}
      </Modal>

      <Modal open={!!view} onClose={() => setView(null)} size="lg" title={view?.name}
        footer={view && <div className="flex w-full justify-between"><StatusBadge status={view.status} />{actions(view)}</div>}>
        {view && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <KV label="Kode">{view.code}</KV>
              <KV label="Segmen">{lk.segment.get(view.segmentId)?.name}</KV>
              <KV label="NPWP">{view.npwp || "-"}</KV>
              <KV label="Alamat Domisili">{[view.address, view.city].filter(Boolean).join(", ") || "-"}</KV>
              <KV label="PIC">{view.pic} &middot; {view.phone}</KV>
              <KV label="Email">{view.email}</KV>
              <KV label="Termin Jatuh Tempo">NET {view.termDays} hari</KV>
              <KV label="Credit Limit">{fmtIDR(view.creditLimit)}</KV>
              <KV label="Outstanding / Overdue">{fmtIDR(arBy.get(view.id)?.out ?? 0)} / <span className="text-rose-600">{fmtIDR(arBy.get(view.id)?.overdue ?? 0)}</span></KV>
            </div>
            {view.statusReason && <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800"><b>Alasan:</b> {view.statusReason}</div>}
            <LegalDocs c={view} />
            <Card title="Riwayat Status" bodyClass="p-0">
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
