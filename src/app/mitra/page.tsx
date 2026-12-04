"use client";
import Link from "next/link";
import { useState } from "react";
import { Briefcase, LayoutDashboard, Pencil, Save, Wallet } from "lucide-react";
import { Button, Card, Field, Input, KV, PageHeader, Stat, Textarea, toast } from "@/components/ui";
import { StatusBadge } from "@/components/status";
import { AccountStatus, MissingEntity } from "@/components/AccountStatus";
import { useStore } from "@/lib/store";
import { useMyVendor } from "@/lib/portal";
import { useCurrentUser } from "@/lib/auth";
import { VENDOR_CATEGORY } from "@/lib/vendors";
import { useStaggerIn } from "@/lib/anim";
import type { Vendor } from "@/lib/types";
import { fmtCompact, fmtDate, todayISO } from "@/lib/format";

export default function VendorHome() {
  const ref = useStaggerIn<HTMLDivElement>();
  const user = useCurrentUser();
  const me = useMyVendor();
  const { otherCosts, upsert } = useStore();
  const [edit, setEdit] = useState<Vendor | null>(null);
  if (!me) return <MissingEntity what="vendor" />;
  const jobs = otherCosts.filter((o) => o.vendorId === me.id);
  const thisYear = jobs.filter((o) => o.date.startsWith(todayISO().slice(0, 4)));

  const save = () => {
    if (!edit) return;
    if (!edit.name.trim() || !edit.pic.trim() || !edit.phone.trim()) return toast("Nama perusahaan, PIC & telepon wajib diisi", "error");
    upsert("vendors", { ...edit, history: [...edit.history, { date: todayISO(), action: "Profil diperbarui", note: "Diubah oleh vendor melalui portal" }] });
    toast("Profil diperbarui");
    setEdit(null);
  };

  return (
    <div ref={ref}>
      <PageHeader icon={LayoutDashboard} title={`Selamat datang, ${user?.name ?? ""}`} description={`${me.code} · ${me.name}`} />
      <AccountStatus status={me.status} reason={me.statusReason} />
      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat icon={Briefcase} label="Total Pekerjaan" value={jobs.length} format={(n) => `${Math.round(n)}`} tone="sky" hint={<Link className="text-brand-700 hover:underline" href="/mitra/pekerjaan">Lihat pekerjaan</Link>} />
        <Stat icon={Wallet} label={`Nilai Pekerjaan ${todayISO().slice(0, 4)}`} value={thisYear.reduce((s, o) => s + o.amount, 0)} format={fmtCompact} tone="emerald" />
        <Stat icon={Wallet} label="Nilai Seluruh Pekerjaan" value={jobs.reduce((s, o) => s + o.amount, 0)} format={fmtCompact} tone="violet" />
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="Profil Perusahaan"
          actions={!edit && <Button size="sm" variant="secondary" icon={Pencil} onClick={() => setEdit({ ...me })}>Ubah Profil</Button>}>
          {edit ? (
            <div className="grid grid-cols-2 gap-4">
              <Field label="Nama Perusahaan" required className="col-span-2"><Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
              <Field label="NPWP"><Input value={edit.npwp} onChange={(e) => setEdit({ ...edit, npwp: e.target.value })} /></Field>
              <Field label="Kota"><Input value={edit.city} onChange={(e) => setEdit({ ...edit, city: e.target.value })} /></Field>
              <Field label="Alamat" className="col-span-2"><Textarea rows={2} value={edit.address} onChange={(e) => setEdit({ ...edit, address: e.target.value })} /></Field>
              <Field label="Nama PIC" required><Input value={edit.pic} onChange={(e) => setEdit({ ...edit, pic: e.target.value })} /></Field>
              <Field label="No. HP" required><Input value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></Field>
              <Field label="Rekening Bank" className="col-span-2"><Input value={edit.bankAccount} onChange={(e) => setEdit({ ...edit, bankAccount: e.target.value })} /></Field>
              <div className="col-span-2 flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setEdit(null)}>Batal</Button>
                <Button icon={Save} onClick={save}>Simpan</Button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <KV label="Kode">{me.code}</KV>
              <KV label="Kategori">{VENDOR_CATEGORY[me.category]}</KV>
              <KV label="Status"><StatusBadge status={me.status} /></KV>
              <KV label="NPWP">{me.npwp || "-"}</KV>
              <KV label="PIC">{me.pic}</KV>
              <KV label="Telepon">{me.phone || "-"}</KV>
              <KV label="Email">{me.email}</KV>
              <KV label="Kota">{me.city || "-"}</KV>
              <KV label="Rekening Bank">{me.bankAccount || "-"}</KV>
              <div className="col-span-2 sm:col-span-3"><KV label="Alamat">{me.address || "-"}</KV></div>
            </div>
          )}
        </Card>
        <Card title="Riwayat Akun" bodyClass="p-0">
          <ol className="relative ml-5 border-l border-slate-200 py-3">
            {me.history.map((h, i) => (
              <li key={i} className="mb-3 ml-4 pr-4">
                <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-brand-500" />
                <div className="text-sm font-medium text-slate-800">{h.action}</div>
                <div className="text-xs text-slate-500">{fmtDate(h.date)}{h.note ? ` — ${h.note}` : ""}</div>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
}
