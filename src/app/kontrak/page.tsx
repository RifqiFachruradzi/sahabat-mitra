"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, CheckCircle2, Eye, FileSignature, Pencil, Plus, Truck } from "lucide-react";
import { Button, Card, DataTable, Field, IconButton, Input, KV, Modal, PageHeader, Select, Tabs, Textarea, toast, useConfirm } from "@/components/ui";
import { StatusBadge } from "@/components/status";
import { Flow } from "@/components/Flow";
import { ItemsEditor } from "@/components/ItemsEditor";
import { useInvoiceViews, useLookup, useStore } from "@/lib/store";
import { UNIT_TYPES } from "@/lib/options";
import { useOptions } from "@/lib/options";
import { useQueryParam } from "@/lib/useQueryParam";
import { useStaggerIn } from "@/lib/anim";
import { contractDrivers, contractMonthly, contractUnits } from "@/lib/ar";
import type { Contract, ContractStatus } from "@/lib/types";
import { addDays, addMonths, fmtDate, fmtIDR, nextNo, todayISO, uid } from "@/lib/format";

export default function KontrakPage() {
  const ref = useStaggerIn<HTMLDivElement>();
  const router = useRouter();
  const { contracts, quotations, customers, units, drivers, upsert, patch } = useStore();
  const lk = useLookup();
  const opt = useOptions();
  const views = useInvoiceViews();
  const qParam = useQueryParam("q");
  const [tab, setTab] = useState<"all" | ContractStatus>("all");
  const [edit, setEdit] = useState<Contract | null>(null);
  const [view, setView] = useState<Contract | null>(null);
  const { ask, node } = useConfirm();

  const blank = (qid?: string): Contract => {
    const q = quotations.find((x) => x.id === qid);
    const c = customers.find((x) => x.id === (q?.customerId ?? opt.activeCustomers[0]?.value));
    const months = Math.max(1, ...(q?.items.filter((i) => i.kind !== "daily").map((i) => i.months) ?? [12]));
    const start = addMonths(todayISO().slice(0, 8) + "01", 1);
    return {
      id: uid(), no: nextNo("CTR", contracts), customerId: c?.id ?? "", quotationId: q?.id, segmentId: c?.segmentId ?? "",
      startDate: start, endDate: addDays(addMonths(start, months), -1), termDays: c?.termDays ?? 30, status: "draft", note: "",
      items: q
        ? q.items.map((i) => ({ id: uid(), kind: i.kind ?? "unit", unitType: i.unitType, qty: i.qty, price: i.price, withDriver: i.withDriver, days: i.kind === "daily" ? i.months : undefined }))
        : [{ id: uid(), kind: "unit", unitType: UNIT_TYPES[0], qty: 1, price: 0 }],
    };
  };

  useEffect(() => {
    if (!qParam) return;
    const q = quotations.find((x) => x.id === qParam);
    const c = customers.find((x) => x.id === q?.customerId);
    if (c && c.status !== "active") { toast(`Customer ${c.name} belum aktif (status: ${c.status}). Approve customer terlebih dahulu.`, "error"); return; }
    setEdit(blank(qParam));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qParam]);

  const save = () => {
    if (!edit) return;
    const c = customers.find((x) => x.id === edit.customerId);
    if (!c) return toast("Customer wajib dipilih", "error");
    if (c.status !== "active") return toast("Kontrak hanya untuk customer berstatus aktif", "error");
    if (edit.endDate <= edit.startDate) return toast("Tanggal akhir harus setelah tanggal mulai", "error");
    upsert("contracts", edit);
    toast("Kontrak tersimpan");
    setEdit(null);
    if (qParam) router.replace("/kontrak");
  };

  const rows = [...(tab === "all" ? contracts : contracts.filter((k) => k.status === tab))].reverse();

  return (
    <div ref={ref}>
      <PageHeader icon={FileSignature} title="Kontrak Customer" description="Kontrak sewa berdasarkan penawaran yang diterima"
        actions={<Button icon={Plus} onClick={() => setEdit(blank())}>Kontrak Baru</Button>} />
      <Flow active="/kontrak" />
      <DataTable rows={rows} search={(k) => `${k.no} ${lk.customer.get(k.customerId)?.name}`}
        toolbar={<Tabs value={tab} onChange={setTab} tabs={[{ value: "all", label: "Semua" }, { value: "draft", label: "Draft" }, { value: "active", label: "Aktif" }, { value: "ended", label: "Selesai" }, { value: "terminated", label: "Terminasi" }]} />}
        columns={[
          { key: "no", header: "No. Kontrak", render: (k) => <div><div className="font-mono text-xs font-semibold">{k.no}</div><div className="text-[11px] text-slate-400">{quotations.find((q) => q.id === k.quotationId)?.no ?? "-"}</div></div> },
          { key: "c", header: "Customer", render: (k) => <div><div className="font-medium">{lk.customer.get(k.customerId)?.name}</div><div className="text-xs text-slate-500">{lk.segment.get(k.segmentId)?.name}</div></div> },
          { key: "p", header: "Periode", render: (k) => <span className="text-xs">{fmtDate(k.startDate)} - {fmtDate(k.endDate)}</span> },
          { key: "t", header: "Termin", align: "right", render: (k) => `NET ${k.termDays}` },
          { key: "u", header: "Unit / Driver", align: "center", render: (k) => {
            const du = units.filter((u) => u.contractId === k.id).length, nu = contractUnits(k);
            const dd = drivers.filter((d) => d.contractId === k.id).length, nd = contractDrivers(k);
            const ok = du >= nu && dd >= nd;
            return <span className={ok ? "font-semibold text-emerald-600" : "font-semibold text-amber-600"}>{du}/{nu}{nd ? ` · ${dd}/${nd}` : ""}</span>;
          } },
          { key: "m", header: "Nilai / Bulan", align: "right", render: (k) => fmtIDR(contractMonthly(k)) },
          { key: "ar", header: "Outstanding", align: "right", render: (k) => fmtIDR(views.filter((v) => v.contractId === k.id).reduce((s, v) => s + v.outstanding, 0)) },
          { key: "s", header: "Status", render: (k) => <StatusBadge status={k.status} /> },
          { key: "a", header: "", align: "right", render: (k) => (
            <div className="flex justify-end">
              <IconButton icon={Eye} title="Detail" onClick={() => setView(k)} />
              {k.status === "draft" && <>
                <IconButton icon={Pencil} title="Ubah" onClick={() => setEdit(structuredClone(k))} />
                <IconButton icon={CheckCircle2} title="Aktifkan" tone="emerald" onClick={async () => {
                  if (await ask("Aktifkan kontrak?", "Kontrak aktif dapat dilakukan deployment unit & penagihan.", { tone: "success" })) { patch("contracts", k.id, { status: "active" }); toast("Kontrak aktif"); }
                }} />
              </>}
              {k.status === "active" && <>
                <IconButton icon={Truck} title="Deploy unit & driver" tone="brand" onClick={() => router.push(`/deployment?c=${k.id}`)} />
                <IconButton icon={Ban} title="Terminasi" tone="rose" onClick={async () => {
                  if (units.some((u) => u.contractId === k.id)) return toast("Tarik semua unit terlebih dahulu di menu Deployment", "error");
                  const r = await ask("Terminasi kontrak", `Kontrak ${k.no} akan diterminasi.`, { tone: "danger", withReason: true });
                  if (r) { patch("contracts", k.id, { status: "terminated", note: `${k.note}\nTerminasi: ${r}`.trim() }); toast("Kontrak diterminasi"); }
                }} />
              </>}
            </div>
          ) },
        ]} />

      <Modal open={!!edit} onClose={() => setEdit(null)} size="lg" title="Kontrak"
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Batal</Button><Button onClick={save}>Simpan</Button></>}>
        {edit && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <Field label="No. Kontrak"><Input value={edit.no} onChange={(e) => setEdit({ ...edit, no: e.target.value })} /></Field>
              <Field label="Customer (aktif)" required className="sm:col-span-2">
                <Select value={edit.customerId} options={opt.activeCustomers} placeholder="Pilih customer" onChange={(e) => {
                  const c = customers.find((x) => x.id === e.target.value);
                  setEdit({ ...edit, customerId: e.target.value, segmentId: c?.segmentId ?? edit.segmentId, termDays: c?.termDays ?? edit.termDays });
                }} />
              </Field>
              <Field label="Segmen / Bisnis Area"><Select value={edit.segmentId} options={opt.segments} onChange={(e) => setEdit({ ...edit, segmentId: e.target.value })} /></Field>
              <Field label="Tanggal Mulai"><Input type="date" value={edit.startDate} onChange={(e) => setEdit({ ...edit, startDate: e.target.value })} /></Field>
              <Field label="Tanggal Berakhir"><Input type="date" value={edit.endDate} onChange={(e) => setEdit({ ...edit, endDate: e.target.value })} /></Field>
              <Field label="Termin Pembayaran (hari)" hint="Default dari master customer"><Input type="number" value={edit.termDays} onChange={(e) => setEdit({ ...edit, termDays: Number(e.target.value) })} /></Field>
              <Field label="Ref. Penawaran" className="sm:col-span-2"><Select value={edit.quotationId ?? ""} placeholder="-" options={quotations.filter((q) => q.customerId === edit.customerId && q.status === "accepted").map((q) => ({ value: q.id, label: q.no }))} onChange={(e) => setEdit({ ...edit, quotationId: e.target.value || undefined })} /></Field>
            </div>
            <ItemsEditor items={edit.items} onChange={(items) => setEdit({ ...edit, items })} />
            <Field label="Catatan"><Textarea rows={2} value={edit.note} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></Field>
          </div>
        )}
      </Modal>

      <Modal open={!!view} onClose={() => setView(null)} size="lg" title={`Kontrak ${view?.no ?? ""}`}>
        {view && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <KV label="Customer">{lk.customer.get(view.customerId)?.name}</KV>
              <KV label="Periode">{fmtDate(view.startDate)} - {fmtDate(view.endDate)}</KV>
              <KV label="Termin">NET {view.termDays} hari</KV>
              <KV label="Nilai / Bulan">{fmtIDR(contractMonthly(view))}</KV>
            </div>
            <Card title="Unit & Driver Terdeploy" bodyClass="p-0">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="p-2 text-left">No. Polisi</th><th className="p-2 text-left">Tipe</th><th className="p-2 text-left">Driver</th></tr></thead>
                <tbody>{units.filter((u) => u.contractId === view.id).map((u) => (
                  <tr key={u.id} className="border-t"><td className="p-2 font-mono text-xs">{u.plate}</td><td className="p-2">{u.type}</td><td className="p-2">{drivers.find((d) => d.unitId === u.id)?.name ?? "-"}</td></tr>
                ))}{drivers.filter((d) => d.contractId === view.id && !d.unitId).map((d) => (
                  <tr key={d.id} className="border-t"><td className="p-2 text-slate-400">-</td><td className="p-2">Driver</td><td className="p-2">{d.name}</td></tr>
                ))}</tbody>
              </table>
            </Card>
            <Card title="Invoice" bodyClass="p-0">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="p-2 text-left">No.</th><th className="p-2 text-left">Periode</th><th className="p-2 text-right">Total</th><th className="p-2 text-right">Outstanding</th><th className="p-2">Status</th></tr></thead>
                <tbody>{views.filter((v) => v.contractId === view.id).slice(-12).reverse().map((v) => (
                  <tr key={v.id} className="border-t"><td className="p-2 font-mono text-xs">{v.no}</td><td className="p-2">{v.period}</td><td className="p-2 text-right">{fmtIDR(v.total)}</td><td className="p-2 text-right">{fmtIDR(v.outstanding)}</td><td className="p-2 text-center"><StatusBadge status={v.displayStatus} /></td></tr>
                ))}</tbody>
              </table>
            </Card>
          </div>
        )}
      </Modal>
      {node}
    </div>
  );
}
