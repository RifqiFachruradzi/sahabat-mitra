"use client";
import { useEffect, useMemo, useState } from "react";
import { Calculator, Car, Pencil, Plus, Trash2, Wand2 } from "lucide-react";
import clsx from "clsx";
import { Badge, Button, Card, DataTable, Field, IconButton, Input, Modal, NumberInput, PageHeader, Select, Tabs, toast } from "@/components/ui";
import { Flow } from "@/components/Flow";
import { useLookup, useStore } from "@/lib/store";
import { defaultAcquisition } from "@/lib/options";
import { useQueryParam } from "@/lib/useQueryParam";
import { useStaggerIn } from "@/lib/anim";
import { acquisitionCalc, costPrice, costTotal, syncCostLines } from "@/lib/ar";
import type { Acquisition, CostCategory, CostStructure, PriceBasis } from "@/lib/types";
import { fmtDate, fmtIDR, nextNo, todayISO, uid } from "@/lib/format";

const CATS: { value: CostCategory; label: string }[] = [
  { value: "depresiasi", label: "Depresiasi Unit" },
  { value: "driver", label: "Biaya Driver" },
  { value: "maintenance", label: "Maintenance" },
  { value: "asuransi", label: "Asuransi" },
  { value: "pajak", label: "Pajak & Perizinan" },
  { value: "overhead", label: "Overhead" },
  { value: "lainnya", label: "Lainnya" },
];
const COLORS = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#64748b"];

const fmtLife = (m: number) => `${m} bln${m % 12 === 0 ? ` (${m / 12} thn)` : ` (${(m / 12).toFixed(1)} thn)`}`;

export default function CostStructurePage() {
  const ref = useStaggerIn<HTMLDivElement>();
  const { costStructures, quotations, upsert, remove, patch } = useStore();
  const lk = useLookup();
  const qParam = useQueryParam("q");
  const [qId, setQId] = useState("");
  const [edit, setEditRaw] = useState<CostStructure | null>(null);
  const setEdit = (cs: CostStructure | null) => setEditRaw(cs ? syncCostLines(cs) : null);

  useEffect(() => { if (qParam) setQId(qParam); }, [qParam]);

  const q = quotations.find((x) => x.id === qId);
  const rows = useMemo(() => [...(qId ? costStructures.filter((c) => c.quotationId === qId) : costStructures)].reverse(), [costStructures, qId]);
  const itemOf = (cs: CostStructure) => quotations.find((x) => x.id === cs.quotationId)?.items.find((i) => i.id === cs.quotationItemId);

  const blank = (quotationId: string, itemId: string): CostStructure => {
    const it = quotations.find((x) => x.id === quotationId)?.items.find((i) => i.id === itemId);
    return {
      id: uid(), no: nextNo("CST", costStructures), quotationId, quotationItemId: itemId, date: todayISO(), marginPct: 15, note: "",
      acquisition: defaultAcquisition(it?.unitType ?? ""),
      lines: [
        { id: uid(), category: "depresiasi", name: "Depresiasi unit", amount: 0 },
        ...(it?.withDriver ? [{ id: uid(), category: "driver" as const, name: "Gaji & tunjangan driver", amount: 7_200_000 }] : []),
        { id: uid(), category: "maintenance", name: "Servis berkala & ban", amount: 650_000 },
        { id: uid(), category: "asuransi", name: "Asuransi all risk", amount: 0, pct: 2.5 },
        { id: uid(), category: "pajak", name: "Pajak STNK & KIR", amount: 250_000 },
        { id: uid(), category: "overhead", name: "Overhead & GPS", amount: 350_000 },
      ],
    };
  };

  const openEdit = (cs: CostStructure) => {
    const c = structuredClone(cs);
    if (!c.acquisition) c.acquisition = defaultAcquisition(itemOf(cs)?.unitType ?? "");
    setEdit(c);
  };

  const apply = (cs: CostStructure) => {
    const qq = quotations.find((x) => x.id === cs.quotationId);
    if (!qq) return;
    if (qq.status !== "draft") return toast("Harga hanya bisa diterapkan ke penawaran berstatus draft", "error");
    patch("quotations", qq.id, { items: qq.items.map((i) => (i.id === cs.quotationItemId ? { ...i, price: costPrice(cs) } : i)) });
    toast("Harga jual diterapkan ke penawaran");
  };

  const setAcq = (p: Partial<Acquisition>) => edit?.acquisition && setEdit({ ...edit, acquisition: { ...edit.acquisition, ...p } });
  const setLine = (i: number, p: Partial<CostStructure["lines"][number]>) => edit && setEdit({ ...edit, lines: edit.lines.map((x, j) => (j === i ? { ...x, ...p } : x)) });

  const a = edit?.acquisition;
  const calc = a ? acquisitionCalc(a) : null;
  const price = edit ? costPrice(edit) : 0;
  const total = edit ? costTotal(edit) : 0;

  return (
    <div ref={ref}>
      <PageHeader icon={Calculator} title="Cost Structure" description="Struktur biaya per unit/bulan: harga perolehan kendaraan, depresiasi, biaya operasional & margin" />
      <Flow active="/cost-structure" />
      <Card title="Pilih Penawaran" className="mb-5">
        <div className="grid gap-4 md:grid-cols-[1fr_2fr]">
          <Select value={qId} placeholder="Semua penawaran" onChange={(e) => setQId(e.target.value)}
            options={[...quotations].reverse().map((x) => ({ value: x.id, label: `${x.no} - ${lk.customer.get(x.customerId)?.name}` }))} />
          {q && (
            <div className="flex flex-wrap gap-2">
              {q.items.map((it) => {
                const has = costStructures.find((c) => c.quotationId === q.id && c.quotationItemId === it.id);
                return (
                  <Button key={it.id} size="sm" variant={has ? "secondary" : "primary"} icon={has ? Pencil : Plus}
                    onClick={() => (has ? openEdit(has) : setEdit(blank(q.id, it.id)))}>
                    {it.unitType}{it.withDriver ? " + Driver" : ""} ({it.qty} unit)
                  </Button>
                );
              })}
            </div>
          )}
        </div>
      </Card>
      <DataTable rows={rows} search={(c) => c.no}
        columns={[
          { key: "no", header: "No.", render: (c) => <div><div className="font-mono text-xs font-semibold">{c.no}</div><div className="text-[11px] text-slate-400">{fmtDate(c.date)}</div></div> },
          { key: "q", header: "Penawaran / Customer", render: (c) => {
            const qq = quotations.find((x) => x.id === c.quotationId);
            return <div><div className="text-xs font-semibold">{qq?.no}</div><div className="text-xs text-slate-500">{lk.customer.get(qq?.customerId ?? "")?.name}</div></div>;
          } },
          { key: "it", header: "Item", render: (c) => { const it = itemOf(c); return it ? `${it.unitType}${it.withDriver ? " + Driver" : ""}` : "-"; } },
          { key: "acq", header: "Harga Perolehan", align: "right", render: (c) => c.acquisition ? (
            <div><div>{fmtIDR(acquisitionCalc(c.acquisition).total)}</div><div className="text-[11px] text-slate-400">{c.acquisition.basis === "OTR" ? "On The Road" : "Off The Road"}</div></div>
          ) : <span className="text-slate-400">-</span> },
          { key: "life", header: "Masa Manfaat", align: "right", render: (c) => c.acquisition ? fmtLife(c.acquisition.usefulLifeMonths) : "-" },
          { key: "cost", header: "Total Biaya/Bln", align: "right", render: (c) => fmtIDR(costTotal(c)) },
          { key: "m", header: "Margin", align: "right", render: (c) => `${c.marginPct}%` },
          { key: "p", header: "Harga Saran", align: "right", render: (c) => <b>{fmtIDR(costPrice(c))}</b> },
          { key: "qp", header: "Harga Penawaran", align: "right", render: (c) => {
            const it = itemOf(c); if (!it) return "-";
            const m = it.price ? ((it.price - costTotal(c)) / it.price) * 100 : 0;
            return <div><div>{fmtIDR(it.price)}</div><Badge tone={m < 10 ? "rose" : m < 15 ? "amber" : "emerald"}>GPM {m.toFixed(1)}%</Badge></div>;
          } },
          { key: "a", header: "", align: "right", render: (c) => (
            <div className="flex justify-end">
              <IconButton icon={Wand2} title="Terapkan harga ke penawaran" tone="brand" onClick={() => apply(c)} />
              <IconButton icon={Pencil} title="Ubah" onClick={() => openEdit(c)} />
              <IconButton icon={Trash2} title="Hapus" tone="rose" onClick={() => { remove("costStructures", c.id); toast("Dihapus"); }} />
            </div>
          ) },
        ]} />

      <Modal open={!!edit} onClose={() => setEdit(null)} size="xl" title={`Cost Structure per Unit / Bulan${edit && itemOf(edit) ? ` — ${itemOf(edit)!.unitType}` : ""}`}
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Batal</Button>
          <Button variant="secondary" icon={Wand2} onClick={() => { if (edit) { upsert("costStructures", edit); apply(edit); setEdit(null); } }}>Simpan & Terapkan</Button>
          <Button onClick={() => {
            if (!edit) return;
            if (a && a.usefulLifeMonths <= 0) return toast("Masa manfaat harus > 0 bulan", "error");
            upsert("costStructures", edit); toast("Cost structure tersimpan"); setEdit(null);
          }}>Simpan</Button></>}>
        {edit && a && calc && (
          <div className="space-y-5">
            {/* ---------- Harga Perolehan ---------- */}
            <div className="rounded-xl border border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-800"><Car className="h-4 w-4 text-brand-600" />Harga Perolehan Kendaraan (per unit)</div>
                <Tabs<PriceBasis> value={a.basis} onChange={(basis) => setAcq({ basis })} tabs={[{ value: "OFF", label: "Off The Road" }, { value: "OTR", label: "On The Road (OTR)" }]} />
              </div>
              <div className="grid gap-5 p-4 lg:grid-cols-[3fr_2fr]">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  <Field label="Harga Kendaraan (Rp)" hint="Harga sebelum diskon & pajak" className="col-span-2 sm:col-span-1"><NumberInput value={a.price} onChange={(price) => setAcq({ price })} /></Field>
                  <Field label="Diskon (%)" hint={`= ${fmtIDR(calc.discount)}`}><NumberInput value={a.discountPct} onChange={(v) => setAcq({ discountPct: Math.min(100, Math.max(0, v)) })} /></Field>
                  <Field label="PPnBM (%)" hint={`= ${fmtIDR(calc.ppnbm)}`}><NumberInput value={a.ppnbmPct} onChange={(v) => setAcq({ ppnbmPct: Math.max(0, v) })} /></Field>
                  <Field label="PPN (%)" hint={`= ${fmtIDR(calc.ppn)}`}><NumberInput value={a.ppnPct} onChange={(v) => setAcq({ ppnPct: Math.max(0, v) })} /></Field>
                  <Field label="Biaya Surat-surat Kendaraan (Rp)" hint={a.basis === "OTR" ? "BBN-KB, STNK, BPKB, plat nomor" : "Hanya berlaku untuk harga OTR"} className="col-span-2">
                    <NumberInput value={a.docFee} disabled={a.basis !== "OTR"} onChange={(docFee) => setAcq({ docFee })} />
                  </Field>
                  <Field label="Umur / Masa Manfaat (bulan)" hint={fmtLife(a.usefulLifeMonths)}><NumberInput value={a.usefulLifeMonths} onChange={(v) => setAcq({ usefulLifeMonths: Math.max(0, Math.round(v)) })} /></Field>
                  <Field label="Nilai Residu (%)" hint={`= ${fmtIDR(calc.residual)}`}><NumberInput value={a.residualPct} onChange={(v) => setAcq({ residualPct: Math.min(100, Math.max(0, v)) })} /></Field>
                  <label className="col-span-2 flex items-start gap-2 self-center text-sm text-slate-600 sm:col-span-1">
                    <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand-600" checked={a.ppnCapitalized} onChange={(e) => setAcq({ ppnCapitalized: e.target.checked })} />
                    PPN masuk harga perolehan (tidak dikreditkan)
                  </label>
                </div>
                <table className="w-full self-start rounded-lg bg-slate-50 text-sm">
                  <tbody className="[&_td]:px-3 [&_td]:py-1.5">
                    <tr><td>Harga kendaraan</td><td className="text-right tabular-nums">{fmtIDR(a.price)}</td></tr>
                    <tr className="text-rose-600"><td>Diskon {a.discountPct}%</td><td className="text-right tabular-nums">({fmtIDR(calc.discount)})</td></tr>
                    <tr><td>PPnBM {a.ppnbmPct}%</td><td className="text-right tabular-nums">{fmtIDR(calc.ppnbm)}</td></tr>
                    <tr className="border-t border-slate-200 font-medium"><td>DPP</td><td className="text-right tabular-nums">{fmtIDR(calc.dpp)}</td></tr>
                    <tr className={a.ppnCapitalized ? "" : "text-slate-400"}><td>PPN {a.ppnPct}%{a.ppnCapitalized ? "" : " (dikreditkan)"}</td><td className="text-right tabular-nums">{fmtIDR(calc.ppn)}</td></tr>
                    <tr className={a.basis === "OTR" ? "" : "text-slate-400"}><td>Biaya surat-surat {a.basis === "OTR" ? "" : "(Off The Road)"}</td><td className="text-right tabular-nums">{fmtIDR(calc.docs)}</td></tr>
                    <tr className="border-t border-slate-200 font-bold text-slate-900"><td>Total Harga Perolehan</td><td className="text-right tabular-nums">{fmtIDR(calc.total)}</td></tr>
                    <tr className="text-slate-500"><td>Nilai residu {a.residualPct}%</td><td className="text-right tabular-nums">({fmtIDR(calc.residual)})</td></tr>
                    <tr><td>Nilai yang disusutkan</td><td className="text-right tabular-nums">{fmtIDR(calc.depreciable)}</td></tr>
                    <tr className="border-t border-slate-200 font-bold text-brand-700"><td>Depresiasi / bulan ({a.usefulLifeMonths} bln)</td><td className="text-right tabular-nums">{fmtIDR(calc.depMonthly)}</td></tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* ---------- Komponen Biaya ---------- */}
            <div className="rounded-xl border border-slate-200">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                  <tr>
                    <th className="p-2 text-left">Kategori</th>
                    <th className="p-2 text-left">Komponen</th>
                    <th className="w-28 p-2 text-right" title="% per tahun dari total harga perolehan. Jika diisi, biaya/bulan dihitung otomatis">% / Thn</th>
                    <th className="w-44 p-2 text-right">Biaya / Bulan</th>
                    <th className="w-36 p-2 text-right" title="Porsi terhadap harga jual saran">% Harga Jual</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {edit.lines.map((l, i) => {
                    const auto = l.category === "depresiasi";
                    const share = price ? (l.amount / price) * 100 : 0;
                    return (
                      <tr key={l.id} className="border-t border-slate-100">
                        <td className="p-1.5"><Select value={l.category} options={CATS} onChange={(e) => setLine(i, { category: e.target.value as CostCategory })} /></td>
                        <td className="p-1.5"><Input value={l.name} onChange={(e) => setLine(i, { name: e.target.value })} /></td>
                        <td className="p-1.5">
                          {auto ? <div className="px-3 text-right text-xs text-slate-400">{a.usefulLifeMonths ? ((12 / a.usefulLifeMonths) * (100 - a.residualPct)).toFixed(2) : "0"}%</div>
                            : <NumberInput value={l.pct ?? 0} onChange={(v) => setLine(i, { pct: v > 0 ? v : undefined })} />}
                        </td>
                        <td className="p-1.5">
                          <NumberInput value={l.amount} disabled={auto || (l.pct ?? 0) > 0} onChange={(v) => setLine(i, { amount: v })} />
                          {auto && <div className="mt-0.5 text-right text-[10px] text-brand-600">otomatis dari harga perolehan</div>}
                          {!auto && (l.pct ?? 0) > 0 && <div className="mt-0.5 text-right text-[10px] text-brand-600">{l.pct}% × harga perolehan ÷ 12</div>}
                        </td>
                        <td className="p-1.5">
                          <div className="flex items-center justify-end gap-2">
                            <div className="h-1.5 w-12 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${Math.min(100, share)}%`, background: COLORS[i % COLORS.length] }} /></div>
                            <span className="w-12 text-right tabular-nums">{share.toFixed(1)}%</span>
                          </div>
                        </td>
                        <td>{!auto && <IconButton icon={Trash2} title="Hapus" tone="rose" onClick={() => setEdit({ ...edit, lines: edit.lines.filter((_, j) => j !== i) })} />}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="border-t-2 border-slate-200 bg-slate-50 text-sm">
                  <tr><td className="p-2" colSpan={3}><Button size="sm" variant="secondary" icon={Plus} onClick={() => setEdit({ ...edit, lines: [...edit.lines, { id: uid(), category: "lainnya", name: "", amount: 0 }] })}>Tambah Komponen</Button></td>
                    <td className="p-2 text-right font-semibold tabular-nums">{fmtIDR(total)}</td><td className="p-2 text-right font-semibold tabular-nums">{price ? ((total / price) * 100).toFixed(1) : "0.0"}%</td><td /></tr>
                  <tr><td className="p-2 text-right text-slate-500" colSpan={3}>Margin</td><td className="p-2 text-right tabular-nums">{fmtIDR(price - total)}</td><td className="p-2 text-right tabular-nums">{price ? (((price - total) / price) * 100).toFixed(1) : "0.0"}%</td><td /></tr>
                </tfoot>
              </table>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <Field label="Target Margin (%)"><NumberInput value={edit.marginPct} onChange={(v) => setEdit({ ...edit, marginPct: Math.min(90, v) })} /></Field>
              <div className="rounded-lg bg-slate-50 p-3"><div className="text-[11px] font-semibold uppercase text-slate-500">Total Biaya / Bulan</div><div className="text-lg font-bold">{fmtIDR(total)}</div></div>
              <div className="rounded-lg bg-brand-50 p-3"><div className="text-[11px] font-semibold uppercase text-brand-600">Harga Jual Saran / Bulan</div><div className="text-lg font-bold text-brand-700">{fmtIDR(price)}</div></div>
              <div className="rounded-lg bg-slate-50 p-3"><div className="text-[11px] font-semibold uppercase text-slate-500">Payback Harga Perolehan</div><div className="text-lg font-bold">{price - total + calc.depMonthly > 0 ? `${Math.ceil(calc.total / (price - total + calc.depMonthly))} bln` : "-"}</div></div>
            </div>
            <div className="flex h-3 overflow-hidden rounded-full bg-slate-100" title="Komposisi harga jual">
              {edit.lines.map((l, i) => (
                <div key={l.id} title={`${l.name}: ${fmtIDR(l.amount)}`} className={clsx("border-r-2 border-white")} style={{ width: `${(l.amount / (price || 1)) * 100}%`, background: COLORS[i % COLORS.length] }} />
              ))}
              <div className="bg-emerald-300" style={{ width: `${price ? ((price - total) / price) * 100 : 0}%` }} title="Margin" />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
