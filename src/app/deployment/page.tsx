"use client";
import { useEffect, useState } from "react";
import { ArrowDownToLine, Truck, Undo2, UserRound } from "lucide-react";
import { Badge, Button, Card, DataTable, EmptyState, Field, IconButton, Input, Modal, PageHeader, Select, toast, useConfirm } from "@/components/ui";
import { Flow } from "@/components/Flow";
import { useLookup, useStore } from "@/lib/store";
import { useOptions } from "@/lib/options";
import { useQueryParam } from "@/lib/useQueryParam";
import { useStaggerIn } from "@/lib/anim";
import { fmtDate, todayISO, uid } from "@/lib/format";
import { KIND_LABEL } from "@/lib/kinds";

export default function DeploymentPage() {
  const ref = useStaggerIn<HTMLDivElement>();
  const { contracts, units, drivers, deployments, quotations, deals, upsert, patch } = useStore();
  const lk = useLookup();
  const opt = useOptions();
  const cParam = useQueryParam("c");
  const [cid, setCid] = useState("");
  const [form, setForm] = useState<{ mode: "unit" | "driver"; itemType: string; itemId: string; area: string; unitId: string; driverId: string; date: string } | null>(null);
  const { ask, node } = useConfirm();

  useEffect(() => { setCid(cParam ?? opt.activeContracts[0]?.value ?? ""); }, [cParam, opt.activeContracts]);
  const k = contracts.find((x) => x.id === cid);
  const deployed = units.filter((u) => u.contractId === cid);
  /** Area default: lokasi pada pengajuan customer untuk item yang sama */
  const reqArea = (kind: string, type: string) => {
    const deal = deals.find((d) => d.id === quotations.find((q) => q.id === k?.quotationId)?.dealId);
    return deal?.items.find((x) => x.kind === kind && x.unitType === type && x.location)?.location ?? deal?.items.find((x) => x.location)?.location ?? "";
  };

  const deploy = () => {
    if (!form || !k) return;
    if (form.mode === "unit") {
      if (!form.unitId) return toast("Pilih unit", "error");
      patch("units", form.unitId, { status: "deployed", contractId: k.id });
      upsert("deployments", { id: uid(), date: form.date, contractId: k.id, unitId: form.unitId, type: "deploy", note: "Serah terima unit", itemId: form.itemId, area: form.area.trim() });
      toast("Unit berhasil di-deploy");
    } else {
      if (!form.driverId) return toast("Pilih driver", "error");
      patch("drivers", form.driverId, { status: "assigned", contractId: k.id, unitId: form.unitId || undefined });
      upsert("deployments", { id: uid(), date: form.date, contractId: k.id, unitId: form.unitId || undefined, driverId: form.driverId, type: "deploy", note: "Penempatan driver", itemId: form.itemId, area: form.area.trim() });
      toast("Driver berhasil ditempatkan");
    }
    setForm(null);
  };

  const looseDrivers = drivers.filter((d) => d.contractId === cid && !d.unitId);

  const withdrawDriver = async (driverId: string) => {
    const d = lk.driver.get(driverId)!;
    if (!(await ask("Tarik driver?", `Driver ${d.name} akan dilepas dari kontrak.`, { tone: "warning" }))) return;
    patch("drivers", driverId, { status: "available", contractId: undefined, unitId: undefined });
    upsert("deployments", { id: uid(), date: todayISO(), contractId: d.contractId!, driverId, type: "withdraw", note: "Penarikan driver" });
    toast("Driver ditarik");
  };

  const withdraw = async (unitId: string) => {
    const u = lk.unit.get(unitId)!;
    if (!(await ask("Tarik unit?", `Unit ${u.plate} akan ditarik dari kontrak & driver dilepas.`, { tone: "warning" }))) return;
    const d = drivers.find((x) => x.unitId === unitId);
    patch("units", unitId, { status: "available", contractId: undefined });
    if (d) patch("drivers", d.id, { status: "available", contractId: undefined, unitId: undefined });
    upsert("deployments", { id: uid(), date: todayISO(), contractId: u.contractId!, unitId, driverId: d?.id, type: "withdraw", note: "Penarikan unit" });
    toast("Unit ditarik");
  };

  return (
    <div ref={ref}>
      <PageHeader icon={Truck} title="Deploy Unit & Driver" description="Penempatan armada dan pengemudi ke kontrak aktif" />
      <Flow active="/deployment" />
      <Card title="Kontrak" className="mb-5">
        <Select value={cid} options={opt.activeContracts} placeholder="Pilih kontrak aktif" onChange={(e) => setCid(e.target.value)} />
      </Card>
      {k ? (
        <div className="grid gap-5 lg:grid-cols-3">
          <Card title="Kebutuhan Kontrak" className="lg:col-span-1">
            <div className="space-y-3">
              {k.items.map((it) => {
                const isDriver = it.kind === "driver";
                const done = isDriver ? drivers.filter((d) => d.contractId === k.id).length : deployed.filter((u) => u.type === it.unitType).length;
                const pct = Math.min(100, (done / it.qty) * 100);
                return (
                  <div key={it.id} className="rounded-lg border border-slate-200 p-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-sm font-semibold">{it.unitType}</div>
                        <div className="text-xs text-slate-500">{KIND_LABEL[it.kind ?? "unit"]}{it.kind === "daily" ? ` · ${it.days ?? 0} hari` : ""}</div>
                      </div>
                      <Badge tone={done >= it.qty ? "emerald" : "amber"}>{done}/{it.qty}</Badge>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${pct}%` }} /></div>
                    {done < it.qty && (
                      <Button size="sm" className="mt-2 w-full" icon={ArrowDownToLine} onClick={() => setForm({ mode: isDriver ? "driver" : "unit", itemType: it.unitType, itemId: it.id, area: reqArea(it.kind ?? "unit", it.unitType), unitId: "", driverId: "", date: todayISO() })}>
                        {isDriver ? `Tempatkan ${it.unitType}` : `Deploy ${it.unitType}`}
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
          <Card title={`Unit & Driver Terdeploy (${deployed.length} unit · ${drivers.filter((d) => d.contractId === cid).length} driver)`} className="lg:col-span-2" bodyClass="p-0">
            {deployed.length || looseDrivers.length ? (
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="p-3 text-left">No. Polisi</th><th className="p-3 text-left">Unit</th><th className="p-3 text-left">Driver</th><th className="p-3 text-left">Tgl Deploy</th><th /></tr></thead>
                <tbody>{deployed.map((u) => {
                  const d = drivers.find((x) => x.unitId === u.id);
                  const dep = [...deployments].reverse().find((x) => x.unitId === u.id && x.type === "deploy");
                  return (
                    <tr key={u.id} className="border-t border-slate-100">
                      <td className="p-3"><span className="rounded border border-slate-300 bg-slate-50 px-2 py-0.5 font-mono text-xs font-semibold">{u.plate}</span></td>
                      <td className="p-3">{u.type}<div className="text-xs text-slate-500">{u.brand} {u.model}</div></td>
                      <td className="p-3">{d ? <span className="inline-flex items-center gap-1.5"><UserRound className="h-3.5 w-3.5 text-slate-400" />{d.name}</span> : <span className="text-slate-400">-</span>}</td>
                      <td className="p-3">{fmtDate(dep?.date)}</td>
                      <td className="p-3 text-right"><IconButton icon={Undo2} title="Tarik unit" tone="amber" onClick={() => withdraw(u.id)} /></td>
                    </tr>
                  );
                })}
                {looseDrivers.map((d) => (
                  <tr key={d.id} className="border-t border-slate-100 bg-slate-50">
                    <td className="p-3 text-xs text-slate-400">Tanpa unit</td>
                    <td className="p-3">Driver</td>
                    <td className="p-3"><span className="inline-flex items-center gap-1.5"><UserRound className="h-3.5 w-3.5 text-slate-400" />{d.name}</span></td>
                    <td className="p-3">{fmtDate([...deployments].reverse().find((x) => x.driverId === d.id && x.type === "deploy")?.date)}</td>
                    <td className="p-3 text-right"><IconButton icon={Undo2} title="Tarik driver" tone="amber" onClick={() => withdrawDriver(d.id)} /></td>
                  </tr>
                ))}</tbody>
              </table>
            ) : <EmptyState text="Belum ada unit / driver terdeploy" icon={Truck} />}
          </Card>
        </div>
      ) : <Card><EmptyState text="Pilih kontrak aktif untuk melakukan deployment" /></Card>}

      <div className="mt-5">
        <h3 data-anim className="mb-2 text-sm font-semibold text-slate-700">Log Deployment</h3>
        <DataTable rows={[...deployments].reverse()} search={(d) => `${lk.unit.get(d.unitId ?? "")?.plate} ${lk.contract.get(d.contractId)?.no}`} pageSize={8}
          columns={[
            { key: "d", header: "Tanggal", render: (d) => fmtDate(d.date) },
            { key: "t", header: "Aktivitas", render: (d) => <Badge tone={d.type === "deploy" ? "brand" : "amber"}>{d.type === "deploy" ? "Deploy" : "Penarikan"}</Badge> },
            { key: "k", header: "Kontrak", render: (d) => <span className="font-mono text-xs">{lk.contract.get(d.contractId)?.no}</span> },
            { key: "c", header: "Customer", render: (d) => lk.customer.get(lk.contract.get(d.contractId)?.customerId ?? "")?.name },
            { key: "u", header: "Unit", render: (d) => lk.unit.get(d.unitId ?? "")?.plate ?? "-" },
            { key: "dr", header: "Driver", render: (d) => lk.driver.get(d.driverId ?? "")?.name ?? "-" },
          ]} />
      </div>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.mode === "driver" ? `Penempatan ${form?.itemType ?? ""}` : `Deploy ${form?.itemType ?? ""}`}
        footer={<><Button variant="secondary" onClick={() => setForm(null)}>Batal</Button><Button onClick={deploy}>Deploy</Button></>}>
        {form && (
          <div className="space-y-4">
            <Field label="Tanggal Serah Terima"><Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
            <Field label="Area Penempatan" hint="Tampil di Lampiran Kontrak"><Input value={form.area} placeholder="mis. Gudang Cakung, Jakarta Timur" onChange={(e) => setForm({ ...form, area: e.target.value })} /></Field>
            {form.mode === "unit" ? (
              <Field label="Unit Tersedia" required>
                <Select value={form.unitId} placeholder="Pilih unit" onChange={(e) => setForm({ ...form, unitId: e.target.value })}
                  options={units.filter((u) => u.status === "available" && u.type === form.itemType).map((u) => ({ value: u.id, label: `${u.plate} - ${u.brand} ${u.model} (${u.year})` }))} />
              </Field>
            ) : (
              <>
                <Field label="Driver Tersedia" required>
                  <Select value={form.driverId} placeholder="Pilih driver" onChange={(e) => setForm({ ...form, driverId: e.target.value })}
                    options={drivers.filter((d) => d.status === "available").map((d) => ({ value: d.id, label: `${d.code} - ${d.name} (SIM ${d.licenseType})` }))} />
                </Field>
                <Field label="Pasangkan ke Unit (opsional)" hint="Unit kontrak ini yang belum memiliki driver">
                  <Select value={form.unitId} placeholder="Tanpa unit" onChange={(e) => setForm({ ...form, unitId: e.target.value })}
                    options={deployed.filter((u) => !drivers.some((d) => d.unitId === u.id)).map((u) => ({ value: u.id, label: `${u.plate} - ${u.type}` }))} />
                </Field>
              </>
            )}
          </div>
        )}
      </Modal>
      {node}
    </div>
  );
}
