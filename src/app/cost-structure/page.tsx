"use client";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Calculator, Car, Pencil, Plus, Trash2, UserRound, Wand2 } from "lucide-react";
import { Badge, Button, Card, DataTable, Field, IconButton, Input, Modal, NumberInput, PageHeader, Select, Tabs, toast } from "@/components/ui";
import { Flow } from "@/components/Flow";
import { useLookup, useStore } from "@/lib/store";
import { UNIT_TYPES, defaultDriverCost, defaultUnitCost } from "@/lib/options";
import { KIND_LABEL, durationUnit } from "@/lib/kinds";
import { useQueryParam } from "@/lib/useQueryParam";
import { useStaggerIn } from "@/lib/anim";
import { costCalc, driverCostCalc, unitCostCalc } from "@/lib/ar";
import type { CostStructure, Deal, DriverCost, PriceBasis, ProspectItem, UnitCost, WageType } from "@/lib/types";
import { fmtDate, fmtIDR, nextNo, todayISO, uid } from "@/lib/format";

const COLORS = ["#52525b", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#64748b", "#7c3aed", "#a1a1aa"];
const fmtLife = (m: number) => `${m} bln (${(m / 12).toLocaleString("id-ID", { maximumFractionDigits: 1 })} thn)`;
const pct = (v: number, base: number) => (base ? ((v / base) * 100).toFixed(1) : "0.0") + "%";

function Section({ icon: Icon, title, children, right }: { icon?: typeof Car; title: string; children: ReactNode; right?: ReactNode }) {
  return (
    <div className="rounded-lg border border-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">{Icon && <Icon className="h-4 w-4 text-brand-600" />}{title}</div>
        {right}
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

function Breakdown({ rows, cost, margin, marginPct, price, extra }: {
  rows: { key: string; label: string; amount: number }[]; cost: number; margin: number; marginPct: number; price: number; extra?: ReactNode;
}) {
  return (
    <div className="space-y-3">
      <table className="w-full text-sm">
        <thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-1 text-left">Komponen / bulan</th><th className="py-1 text-right">Rp</th><th className="w-16 py-1 text-right">%</th></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.key} className="border-t border-slate-100">
              <td className="py-1.5"><span className="mr-2 inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: COLORS[i % COLORS.length] }} />{r.label}</td>
              <td className="py-1.5 text-right tabular-nums">{fmtIDR(r.amount)}</td>
              <td className="py-1.5 text-right tabular-nums text-slate-500">{pct(r.amount, price)}</td>
            </tr>
          ))}
          <tr className="border-t border-slate-300 font-semibold"><td className="py-1.5">Total Biaya</td><td className="py-1.5 text-right tabular-nums">{fmtIDR(cost)}</td><td className="py-1.5 text-right tabular-nums">{pct(cost, price)}</td></tr>
          <tr className="text-emerald-700"><td className="py-1.5">Margin {marginPct}%</td><td className="py-1.5 text-right tabular-nums">{fmtIDR(margin)}</td><td className="py-1.5 text-right tabular-nums">{pct(margin, price)}</td></tr>
          <tr className="border-t-2 border-slate-300 text-base font-semibold text-brand-700"><td className="py-2">Harga Jual / bulan</td><td className="py-2 text-right tabular-nums">{fmtIDR(price)}</td><td /></tr>
          {extra}
        </tbody>
      </table>
      <div className="flex h-3 overflow-hidden rounded-full bg-slate-100" title="Komposisi harga jual">
        {rows.map((r, i) => <div key={r.key} className="border-r-2 border-white" style={{ width: `${price ? (r.amount / price) * 100 : 0}%`, background: COLORS[i % COLORS.length] }} title={`${r.label}: ${fmtIDR(r.amount)}`} />)}
        <div className="bg-emerald-300" style={{ width: `${price ? (margin / price) * 100 : 0}%` }} title="Margin" />
      </div>
    </div>
  );
}

export default function CostStructurePage() {
  const ref = useStaggerIn<HTMLDivElement>();
  const { costStructures, quotations, deals, customers, upsert, remove, patch } = useStore();
  const lk = useLookup();
  const pParam = useQueryParam("p");
  const [dealId, setDealId] = useState("");
  const [edit, setEdit] = useState<CostStructure | null>(null);

  useEffect(() => { if (pParam) setDealId(pParam); }, [pParam]);

  const eligible = deals.filter((d) => ["confirmed", "quoted", "won"].includes(d.stage));
  const deal = deals.find((d) => d.id === dealId);
  const rows = useMemo(() => [...(dealId ? costStructures.filter((c) => c.dealId === dealId) : costStructures)].reverse(), [costStructures, dealId]);
  const dealOf = (cs: CostStructure) => deals.find((d) => d.id === cs.dealId);
  const itemOf = (cs: CostStructure) => dealOf(cs)?.items.find((i) => i.id === cs.itemId);
  const quoteItemOf = (cs: CostStructure) => quotations.find((q) => q.dealId === cs.dealId)?.items.find((i) => i.sourceItemId === cs.itemId);

  const blank = (d: Deal, it: ProspectItem): CostStructure => {
    const term = customers.find((c) => c.id === d.customerId)?.termDays ?? 30;
    return {
      id: uid(), no: nextNo("CST", costStructures), dealId: d.id, itemId: it.id, kind: it.kind, date: todayISO(),
      marginPct: it.kind === "driver" ? 12 : 15, note: "",
      ...(it.kind === "driver" ? { driver: defaultDriverCost(term) } : { unit: defaultUnitCost(it.unitType) }),
    };
  };

  const apply = (cs: CostStructure) => {
    const q = quotations.find((x) => x.dealId === cs.dealId);
    if (!q) return toast("Belum ada penawaran untuk prospect ini. Harga akan dipakai saat membuat penawaran", "info");
    if (q.status !== "draft") return toast("Harga hanya bisa diterapkan ke penawaran berstatus draft", "error");
    const price = costCalc(cs).sellPrice;
    patch("quotations", q.id, { items: q.items.map((i) => (i.sourceItemId === cs.itemId ? { ...i, price } : i)) });
    toast("Harga jual diterapkan ke penawaran");
  };

  const save = (andApply = false) => {
    if (!edit) return;
    if (edit.unit && edit.unit.usefulLifeMonths <= 0) return toast("Umur / masa manfaat harus > 0 bulan", "error");
    if (edit.marginPct >= 90) return toast("Rate margin harus < 90%", "error");
    upsert("costStructures", edit);
    toast("Cost structure tersimpan");
    if (andApply) apply(edit);
    setEdit(null);
  };

  const u = edit?.unit;
  const dv = edit?.driver;
  const setU = (p: Partial<UnitCost>) => edit?.unit && setEdit({ ...edit, unit: { ...edit.unit, ...p } });
  const setD = (p: Partial<DriverCost>) => edit?.driver && setEdit({ ...edit, driver: { ...edit.driver, ...p } });
  const uc = u && edit ? unitCostCalc(u, edit.marginPct) : null;
  const dc = dv && edit ? driverCostCalc(dv, edit.marginPct) : null;
  const editItem = edit ? itemOf(edit) : undefined;

  return (
    <div ref={ref}>
      <PageHeader icon={Calculator} title="Cost Structure" description="Perhitungan biaya & harga jual per kebutuhan prospect: unit kendaraan dan driver" />
      <Flow active="/cost-structure" />
      <Card title="Pilih Prospect (sudah di-confirm)" className="mb-5">
        <div className="space-y-3">
          <Select value={dealId} placeholder="Semua prospect" onChange={(e) => setDealId(e.target.value)}
            options={[...eligible].reverse().map((d) => ({ value: d.id, label: `${d.no} - ${lk.customer.get(d.customerId)?.name} - ${d.title}` }))} />
          {deal && (
            <div className="flex flex-wrap gap-2">
              {deal.items.map((it) => {
                const has = costStructures.find((c) => c.dealId === deal.id && c.itemId === it.id);
                return (
                  <Button key={it.id} size="sm" variant={has ? "secondary" : "primary"} icon={has ? Pencil : Plus}
                    onClick={() => setEdit(has ? structuredClone(has) : blank(deal, it))}>
                    {KIND_LABEL[it.kind]}: {it.kind === "driver" ? "Driver" : it.unitType} ({it.qty}× {it.duration} {durationUnit(it.kind)})
                  </Button>
                );
              })}
            </div>
          )}
        </div>
      </Card>
      <DataTable rows={rows} search={(c) => `${c.no} ${dealOf(c)?.no} ${lk.customer.get(dealOf(c)?.customerId ?? "")?.name}`}
        columns={[
          { key: "no", header: "No.", render: (c) => <div><div className="font-mono text-xs font-semibold">{c.no}</div><div className="text-[11px] text-slate-400">{fmtDate(c.date)}</div></div> },
          { key: "p", header: "Prospect / Customer", render: (c) => <div><div className="text-xs font-semibold">{dealOf(c)?.no}</div><div className="text-xs text-slate-500">{lk.customer.get(dealOf(c)?.customerId ?? "")?.name}</div></div> },
          { key: "it", header: "Item", render: (c) => { const it = itemOf(c); return <div><Badge tone={c.kind === "unit" ? "brand" : c.kind === "driver" ? "violet" : "amber"}>{KIND_LABEL[c.kind]}</Badge><div className="mt-0.5 text-xs">{c.unit ? `${c.unit.brand} ${c.unit.model} ${c.unit.year}` : "Driver"}{it ? ` · ${it.qty}×` : ""}</div></div>; } },
          { key: "base", header: "Dasar Biaya", align: "right", render: (c) => c.unit
            ? <div><div>{fmtIDR(unitCostCalc(c.unit, c.marginPct).acquisition)}</div><div className="text-[11px] text-slate-400">Harga perolehan · {fmtLife(c.unit.usefulLifeMonths)}</div></div>
            : c.driver ? <div><div>{fmtIDR(c.driver.baseWage)}</div><div className="text-[11px] text-slate-400">{c.driver.wageType} {c.driver.region}</div></div> : "-" },
          { key: "cost", header: "Biaya / Bln", align: "right", render: (c) => fmtIDR(costCalc(c).cost) },
          { key: "m", header: "Margin", align: "right", render: (c) => `${c.marginPct}%` },
          { key: "sell", header: "Harga Jual", align: "right", render: (c) => { const r = costCalc(c); return <div><b>{fmtIDR(r.sellPrice)}</b><div className="text-[11px] text-slate-400">per {r.per}</div></div>; } },
          { key: "qp", header: "Harga Penawaran", align: "right", render: (c) => {
            const qi = quoteItemOf(c); if (!qi) return <span className="text-slate-300">-</span>;
            const r = costCalc(c);
            const cost = c.kind === "daily" ? r.sellPrice * (1 - c.marginPct / 100) : r.cost;
            const m = qi.price ? ((qi.price - cost) / qi.price) * 100 : 0;
            return <div><div>{fmtIDR(qi.price)}</div><Badge tone={m < 10 ? "rose" : m < 15 ? "amber" : "emerald"}>GPM {m.toFixed(1)}%</Badge></div>;
          } },
          { key: "a", header: "", align: "right", render: (c) => (
            <div className="flex justify-end">
              <IconButton icon={Wand2} title="Terapkan harga ke penawaran" tone="brand" onClick={() => apply(c)} />
              <IconButton icon={Pencil} title="Ubah" onClick={() => setEdit(structuredClone(c))} />
              <IconButton icon={Trash2} title="Hapus" tone="rose" onClick={() => { remove("costStructures", c.id); toast("Dihapus"); }} />
            </div>
          ) },
        ]} />

      <Modal open={!!edit} onClose={() => setEdit(null)} size="xl"
        title={edit ? `Cost Structure ${KIND_LABEL[edit.kind]}${editItem ? ` — ${editItem.kind === "driver" ? "Driver" : editItem.unitType} (${editItem.qty}×)` : ""}` : ""}
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Batal</Button>
          <Button variant="secondary" icon={Wand2} onClick={() => save(true)}>Simpan & Terapkan</Button>
          <Button onClick={() => save()}>Simpan</Button></>}>
        {edit && u && uc && (
          <div className="grid gap-5 xl:grid-cols-[3fr_2fr]">
            <div className="space-y-5">
              <Section icon={Car} title="Data Kendaraan">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <Field label="Type"><Select value={u.unitType} options={UNIT_TYPES.map((t) => ({ value: t, label: t }))} onChange={(e) => setU({ unitType: e.target.value })} /></Field>
                  <Field label="Merk"><Input value={u.brand} onChange={(e) => setU({ brand: e.target.value })} /></Field>
                  <Field label="Model"><Input value={u.model} onChange={(e) => setU({ model: e.target.value })} /></Field>
                  <Field label="Tahun Kendaraan"><NumberInput value={u.year} onChange={(v) => setU({ year: Math.round(v) })} /></Field>
                </div>
              </Section>
              <Section title="Harga Perolehan Kendaraan" right={<Tabs<PriceBasis> value={u.basis} onChange={(basis) => setU({ basis })} tabs={[{ value: "OFF", label: "Off The Road" }, { value: "OTR", label: "On The Road (OTR)" }]} />}>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <Field label="Harga Kendaraan (Rp)" hint="Sebelum diskon & pajak" className="col-span-2"><NumberInput value={u.price} onChange={(price) => setU({ price })} /></Field>
                  <Field label="Discount (%)" hint={`= ${fmtIDR(uc.discount)}`}><NumberInput value={u.discountPct} onChange={(v) => setU({ discountPct: Math.min(100, Math.max(0, v)) })} /></Field>
                  <Field label="PPnBM (%)" hint={`= ${fmtIDR(uc.ppnbm)}`}><NumberInput value={u.ppnbmPct} onChange={(v) => setU({ ppnbmPct: Math.max(0, v) })} /></Field>
                  <Field label="PPN (%)" hint={`= ${fmtIDR(uc.ppn)}`}><NumberInput value={u.ppnPct} onChange={(v) => setU({ ppnPct: Math.max(0, v) })} /></Field>
                  <Field label="Biaya Surat-surat (Rp)" hint={u.basis === "OTR" ? "BBN-KB, STNK, BPKB, plat" : "Hanya untuk OTR"}><NumberInput value={u.docFee} disabled={u.basis !== "OTR"} onChange={(docFee) => setU({ docFee })} /></Field>
                  <label className="col-span-2 flex items-start gap-2 self-center text-sm text-slate-600">
                    <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand-600" checked={u.ppnCapitalized} onChange={(e) => setU({ ppnCapitalized: e.target.checked })} />
                    PPN masuk harga perolehan (tidak dikreditkan)
                  </label>
                </div>
                <div className="mt-4 grid gap-2 rounded-lg bg-slate-50 p-3 text-sm sm:grid-cols-3">
                  <div><div className="text-[11px] uppercase text-slate-500">DPP (setelah diskon + PPnBM)</div><div className="font-semibold tabular-nums">{fmtIDR(uc.dpp)}</div></div>
                  <div><div className="text-[11px] uppercase text-slate-500">Total Harga Perolehan</div><div className="font-semibold tabular-nums text-slate-900">{fmtIDR(uc.acquisition)}</div></div>
                  <div><div className="text-[11px] uppercase text-slate-500">Nilai Sisa {u.residualPct}%</div><div className="font-semibold tabular-nums">{fmtIDR(uc.residual)}</div></div>
                </div>
              </Section>
              <Section title="Umur & Rate (per tahun)">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <Field label="Umur (bulan)" hint={fmtLife(u.usefulLifeMonths)}><NumberInput value={u.usefulLifeMonths} onChange={(v) => setU({ usefulLifeMonths: Math.max(0, Math.round(v)) })} /></Field>
                  <Field label="% Nilai Sisa" hint="Dari harga perolehan"><NumberInput value={u.residualPct} onChange={(v) => setU({ residualPct: Math.min(100, Math.max(0, v)) })} /></Field>
                  <Field label="Rate Depresiasi (%)" hint="Otomatis: (100% − nilai sisa) ÷ umur"><Input value={`${uc.depRate.toLocaleString("id-ID", { maximumFractionDigits: 2 })}%`} disabled className="text-right" /></Field>
                  <Field label="Rate Interest (%)" hint="Atas rata-rata investasi"><NumberInput value={u.interestRate} onChange={(v) => setU({ interestRate: Math.max(0, v) })} /></Field>
                  <Field label="Rate Asuransi (%)" hint="Dari harga perolehan"><NumberInput value={u.insuranceRate} onChange={(v) => setU({ insuranceRate: Math.max(0, v) })} /></Field>
                  <Field label="Rate Service (%)" hint="Dari harga perolehan"><NumberInput value={u.serviceRate} onChange={(v) => setU({ serviceRate: Math.max(0, v) })} /></Field>
                  <Field label="Rate Opex (%)" hint="Dari harga perolehan"><NumberInput value={u.opexRate} onChange={(v) => setU({ opexRate: Math.max(0, v) })} /></Field>
                  <Field label="Rate Margin (%)" hint="Dari harga jual"><NumberInput value={edit.marginPct} onChange={(v) => setEdit({ ...edit, marginPct: Math.max(0, v) })} /></Field>
                  {edit.kind === "daily" && <Field label="Hari Operasional / Bulan" hint="Untuk harga sewa harian"><NumberInput value={u.workDays} onChange={(v) => setU({ workDays: Math.max(1, Math.round(v)) })} /></Field>}
                </div>
              </Section>
            </div>
            <Section title="Ringkasan Harga Sewa (per unit)">
              <Breakdown rows={uc.components} cost={uc.cost} margin={uc.margin} marginPct={edit.marginPct} price={uc.price}
                extra={edit.kind === "daily" ? <tr className="font-semibold text-amber-700"><td className="py-1">Harga Sewa / hari ({u.workDays} hari)</td><td className="py-1 text-right tabular-nums">{fmtIDR(uc.perDay)}</td><td /></tr> : undefined} />
              {editItem && <div className="mt-4 rounded-lg bg-brand-50 p-3 text-sm text-brand-800">
                Total {editItem.qty} unit × {editItem.duration} {durationUnit(editItem.kind)}: <b>{fmtIDR(editItem.qty * editItem.duration * (edit.kind === "daily" ? uc.perDay : uc.price))}</b>
              </div>}
            </Section>
          </div>
        )}
        {edit && dv && dc && (
          <div className="grid gap-5 xl:grid-cols-[3fr_2fr]">
            <div className="space-y-5">
              <Section icon={UserRound} title="Upah Driver">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <Field label="Dasar Upah"><Select value={dv.wageType} options={(["UMP", "UMK", "UMR"] as WageType[]).map((w) => ({ value: w, label: w }))} onChange={(e) => setD({ wageType: e.target.value as WageType })} /></Field>
                  <Field label="Wilayah"><Input value={dv.region} onChange={(e) => setD({ region: e.target.value })} /></Field>
                  <Field label={`Nilai ${dv.wageType} (Rp/bln)`} className="col-span-2"><NumberInput value={dv.baseWage} onChange={(baseWage) => setD({ baseWage })} /></Field>
                  <Field label="BPJS (%)" hint={`TK + Kesehatan porsi perusahaan = ${fmtIDR(dc.components[1].amount)}`} className="col-span-2"><NumberInput value={dv.bpjsPct} onChange={(v) => setD({ bpjsPct: Math.max(0, v) })} /></Field>
                </div>
              </Section>
              <Section title="Tunjangan & Perlengkapan">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  <Field label="Tunjangan Kehadiran (Rp/bln)"><NumberInput value={dv.attendanceAllowance} onChange={(v) => setD({ attendanceAllowance: v })} /></Field>
                  <Field label="Tunjangan Pulsa (Rp/bln)"><NumberInput value={dv.phoneAllowance} onChange={(v) => setD({ phoneAllowance: v })} /></Field>
                  <Field label="Seragam (Rp/thn)" hint={`= ${fmtIDR(dc.components[4].amount)}/bln`}><NumberInput value={dv.uniformPerYear} onChange={(v) => setD({ uniformPerYear: v })} /></Field>
                  <Field label="ID Card (Rp/thn)" hint={`= ${fmtIDR(dc.components[5].amount)}/bln`}><NumberInput value={dv.idCardPerYear} onChange={(v) => setD({ idCardPerYear: v })} /></Field>
                  <Field label="Tool (Rp/thn)" hint={`= ${fmtIDR(dc.components[6].amount)}/bln`}><NumberInput value={dv.toolPerYear} onChange={(v) => setD({ toolPerYear: v })} /></Field>
                </div>
              </Section>
              <Section title="Overhead, Interest TOP & Margin">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <Field label="Overhead Cost (%)" hint="Dari subtotal biaya driver"><NumberInput value={dv.overheadPct} onChange={(v) => setD({ overheadPct: Math.max(0, v) })} /></Field>
                  <Field label="Interest TOP (%/thn)" hint="Biaya dana selama termin bayar"><NumberInput value={dv.interestTopRate} onChange={(v) => setD({ interestTopRate: Math.max(0, v) })} /></Field>
                  <Field label="TOP (hari)" hint="Default: termin customer"><NumberInput value={dv.topDays} onChange={(v) => setD({ topDays: Math.max(0, Math.round(v)) })} /></Field>
                  <Field label="Margin (%)" hint="Dari harga jual"><NumberInput value={edit.marginPct} onChange={(v) => setEdit({ ...edit, marginPct: Math.max(0, v) })} /></Field>
                </div>
              </Section>
            </div>
            <Section title="Ringkasan Harga Jasa Driver (per orang)">
              <Breakdown rows={dc.components} cost={dc.cost} margin={dc.margin} marginPct={edit.marginPct} price={dc.price} />
              {editItem && <div className="mt-4 rounded-lg bg-brand-50 p-3 text-sm text-brand-800">
                Total {editItem.qty} driver × {editItem.duration} bln: <b>{fmtIDR(editItem.qty * editItem.duration * dc.price)}</b>
              </div>}
            </Section>
          </div>
        )}
      </Modal>
    </div>
  );
}
