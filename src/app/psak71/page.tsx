"use client";
import { useMemo, useState } from "react";
import { BookCheck, Info, Plus, RotateCcw, Save, ShieldAlert, Trash2 } from "lucide-react";
import { Badge, Button, Card, DataTable, Field, IconButton, NumberInput, PageHeader, Select, Stat, toast, useConfirm } from "@/components/ui";
import { useInvoiceViews, useLookup, useStore } from "@/lib/store";
import { useStaggerIn } from "@/lib/anim";
import { BUCKETS, DEFAULT_ECL, computeEcl } from "@/lib/ar";
import type { BucketKey, EclSettings } from "@/lib/types";
import { fmtCompact, fmtDate, fmtIDR, nextNo, todayISO, uid } from "@/lib/format";

export default function Psak71Page() {
  const ref = useStaggerIn<HTMLDivElement>();
  const { ecl, setEcl, eclPostings, upsert, customers, segments } = useStore();
  const views = useInvoiceViews();
  const lk = useLookup();
  const [draft, setDraft] = useState<EclSettings>(structuredClone(ecl));
  const [indCus, setIndCus] = useState("");
  const [indRate, setIndRate] = useState(100);
  const { ask, node } = useConfirm();

  const res = useMemo(() => computeEcl(views, draft), [views, draft]);
  const byBucket = BUCKETS.map((b) => {
    const ls = res.lines.filter((l) => l.bucket === b.key && !l.individual);
    const exp = ls.reduce((s, l) => s + l.exposure, 0);
    const e = ls.reduce((s, l) => s + l.ecl, 0);
    return { ...b, exposure: exp, ecl: e, rate: Math.min(100, draft.rates[b.key] * (1 + draft.forwardLooking / 100)) };
  });
  const indLines = res.lines.filter((l) => l.individual);
  const byCustomer = useMemo(() => {
    const m = new Map<string, { id: string; exposure: number; ecl: number; individual: boolean }>();
    for (const l of res.lines) {
      const r = m.get(l.customerId) ?? { id: l.customerId, exposure: 0, ecl: 0, individual: l.individual };
      r.exposure += l.exposure;
      r.ecl += l.ecl;
      m.set(l.customerId, r);
    }
    return [...m.values()].sort((a, b) => b.ecl - a.ecl);
  }, [res]);
  const bySegment = segments.map((s) => {
    const ls = res.lines.filter((l) => lk.customer.get(l.customerId)?.segmentId === s.id);
    return { s, exposure: ls.reduce((a, l) => a + l.exposure, 0), ecl: ls.reduce((a, l) => a + l.ecl, 0) };
  });

  const prev = eclPostings.length ? eclPostings[eclPostings.length - 1].required : 0;
  const adj = res.total - prev;
  const dirty = JSON.stringify(draft) !== JSON.stringify(ecl);

  const post = async () => {
    if (dirty) return toast("Simpan parameter terlebih dahulu", "error");
    if (!(await ask("Posting cadangan ECL", <div className="space-y-2"><p>Jurnal penyesuaian cadangan kerugian penurunan nilai per {fmtDate(todayISO())}:</p>
      <Journal adj={adj} /></div>, { tone: "primary" }))) return;
    upsert("eclPostings", { id: uid(), no: nextNo("ECL", eclPostings), date: todayISO(), required: Math.round(res.total), previous: Math.round(prev), adjustment: Math.round(adj) });
    toast("Jurnal cadangan ECL diposting");
  };

  return (
    <div ref={ref}>
      <PageHeader icon={ShieldAlert} title="PSAK 71 - Cadangan Kerugian Penurunan Nilai" description="Expected Credit Loss (ECL) piutang usaha dengan pendekatan sederhana (simplified approach / provision matrix)"
        actions={<>
          <Button variant="secondary" icon={RotateCcw} onClick={() => setDraft(structuredClone(DEFAULT_ECL))}>Default</Button>
          <Button variant="secondary" icon={Save} disabled={!dirty} onClick={() => { setEcl(draft); toast("Parameter ECL disimpan"); }}>Simpan Parameter</Button>
          <Button icon={BookCheck} onClick={post}>Posting Jurnal</Button>
        </>} />
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={ShieldAlert} label="Eksposur Piutang" value={res.exposure} format={fmtCompact} />
        <Stat icon={ShieldAlert} label="ECL Dibutuhkan" value={res.total} format={fmtCompact} tone="rose" hint={`Coverage ${res.exposure ? ((res.total / res.exposure) * 100).toFixed(2) : 0}%`} />
        <Stat icon={BookCheck} label="Saldo Cadangan Terakhir" value={prev} format={fmtCompact} tone="violet" hint={eclPostings.length ? `Posting ${fmtDate(eclPostings[eclPostings.length - 1].date)}` : "Belum ada posting"} />
        <Stat icon={BookCheck} label={adj >= 0 ? "Tambahan Cadangan" : "Pemulihan Cadangan"} value={Math.abs(adj)} format={fmtCompact} tone={adj >= 0 ? "amber" : "emerald"} />
      </div>

      <div className="mb-5 grid gap-5 xl:grid-cols-3">
        <Card title="Provision Matrix" subtitle="Loss rate historis per bucket + penyesuaian forward-looking" className="xl:col-span-2" bodyClass="p-0">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
              <tr><th className="p-3 text-left">Bucket Umur</th><th className="w-32 p-3 text-right">Loss Rate Historis (%)</th><th className="p-3 text-right">Rate Disesuaikan</th><th className="p-3 text-right">Eksposur</th><th className="p-3 text-right">ECL</th></tr>
            </thead>
            <tbody>
              {byBucket.map((b) => (
                <tr key={b.key} className="border-t border-slate-100">
                  <td className="p-3 font-medium">{b.label}</td>
                  <td className="p-2"><NumberInput value={draft.rates[b.key as BucketKey]} onChange={(v) => setDraft({ ...draft, rates: { ...draft.rates, [b.key]: Math.min(100, Math.max(0, v)) } })} /></td>
                  <td className="p-3 text-right tabular-nums">{b.rate.toFixed(2)}%</td>
                  <td className="p-3 text-right tabular-nums">{fmtIDR(b.exposure)}</td>
                  <td className="p-3 text-right font-semibold tabular-nums">{fmtIDR(b.ecl)}</td>
                </tr>
              ))}
              <tr className="border-t border-slate-100 bg-amber-50/50">
                <td className="p-3 font-medium">Penilaian Individual (credit-impaired)</td>
                <td className="p-3 text-right text-xs text-slate-500" colSpan={2}>{Object.keys(draft.individual).length} customer</td>
                <td className="p-3 text-right tabular-nums">{fmtIDR(indLines.reduce((s, l) => s + l.exposure, 0))}</td>
                <td className="p-3 text-right font-semibold tabular-nums">{fmtIDR(indLines.reduce((s, l) => s + l.ecl, 0))}</td>
              </tr>
            </tbody>
            <tfoot><tr className="border-t-2 border-slate-200 bg-slate-50 font-semibold"><td className="p-3" colSpan={3}>Total</td><td className="p-3 text-right">{fmtIDR(res.exposure)}</td><td className="p-3 text-right">{fmtIDR(res.total)}</td></tr></tfoot>
          </table>
        </Card>
        <div className="space-y-5">
          <Card title="Forward-Looking Adjustment">
            <Field label="Penyesuaian makroekonomi (%)" hint="Contoh: proyeksi PDB, inflasi, harga komoditas. Positif = memperburuk loss rate.">
              <NumberInput value={draft.forwardLooking} onChange={(v) => setDraft({ ...draft, forwardLooking: v })} />
            </Field>
          </Card>
          <Card title="Penilaian Individual">
            <div className="space-y-2">
              <div className="flex gap-2">
                <Select value={indCus} placeholder="Pilih customer" options={customers.filter((c) => draft.individual[c.id] === undefined).map((c) => ({ value: c.id, label: c.name }))} onChange={(e) => setIndCus(e.target.value)} />
                <NumberInput value={indRate} onChange={setIndRate} className="!w-20" />
                <IconButton icon={Plus} title="Tambah" tone="brand" onClick={() => { if (!indCus) return; setDraft({ ...draft, individual: { ...draft.individual, [indCus]: Math.min(100, indRate) } }); setIndCus(""); }} />
              </div>
              {Object.entries(draft.individual).map(([cid, r]) => (
                <div key={cid} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-sm">
                  <span>{lk.customer.get(cid)?.name}</span>
                  <span className="flex items-center gap-1"><Badge tone="rose">{r}%</Badge>
                    <IconButton icon={Trash2} title="Hapus" tone="rose" onClick={() => { const n = { ...draft.individual }; delete n[cid]; setDraft({ ...draft, individual: n }); }} /></span>
                </div>
              ))}
              {!Object.keys(draft.individual).length && <p className="text-xs text-slate-400">Belum ada customer dengan penilaian individual.</p>}
            </div>
          </Card>
        </div>
      </div>

      <div className="mb-5 grid gap-5 lg:grid-cols-2">
        <Card title="Usulan Jurnal Penyesuaian"><Journal adj={adj} /></Card>
        <Card title="ECL per Segmen / Bisnis Area" bodyClass="p-0">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="p-3 text-left">Segmen</th><th className="p-3 text-right">Eksposur</th><th className="p-3 text-right">ECL</th><th className="p-3 text-right">Coverage</th></tr></thead>
            <tbody>{bySegment.map((x) => (
              <tr key={x.s.id} className="border-t border-slate-100"><td className="p-3"><span className="mr-2 inline-block h-2.5 w-2.5 rounded-sm" style={{ background: x.s.color }} />{x.s.name}</td><td className="p-3 text-right">{fmtCompact(x.exposure)}</td><td className="p-3 text-right">{fmtCompact(x.ecl)}</td><td className="p-3 text-right">{x.exposure ? ((x.ecl / x.exposure) * 100).toFixed(2) : "0.00"}%</td></tr>
            ))}</tbody>
          </table>
        </Card>
      </div>

      <h3 data-anim className="mb-2 text-sm font-semibold text-slate-700">ECL per Customer</h3>
      <DataTable rows={byCustomer} search={(r) => lk.customer.get(r.id)?.name ?? ""} pageSize={8}
        columns={[
          { key: "c", header: "Customer", render: (r) => <div className="flex items-center gap-2">{lk.customer.get(r.id)?.name}{r.individual && <Badge tone="rose">Individual</Badge>}</div> },
          { key: "e", header: "Eksposur", align: "right", render: (r) => fmtIDR(r.exposure) },
          { key: "l", header: "ECL", align: "right", render: (r) => <b>{fmtIDR(r.ecl)}</b> },
          { key: "p", header: "Coverage", align: "right", render: (r) => `${((r.ecl / r.exposure) * 100).toFixed(2)}%` },
        ]} />

      <h3 data-anim className="mb-2 mt-5 text-sm font-semibold text-slate-700">Riwayat Posting Cadangan</h3>
      <DataTable rows={[...eclPostings].reverse()} empty="Belum ada posting cadangan"
        columns={[
          { key: "no", header: "No. Jurnal", render: (p) => <span className="font-mono text-xs">{p.no}</span> },
          { key: "d", header: "Tanggal", render: (p) => fmtDate(p.date) },
          { key: "pr", header: "Saldo Awal", align: "right", render: (p) => fmtIDR(p.previous) },
          { key: "a", header: "Penyesuaian", align: "right", render: (p) => <span className={p.adjustment >= 0 ? "text-rose-600" : "text-emerald-600"}>{fmtIDR(p.adjustment)}</span> },
          { key: "r", header: "Saldo Cadangan", align: "right", render: (p) => <b>{fmtIDR(p.required)}</b> },
        ]} />

      <div data-anim className="mt-5 flex gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
        <Info className="h-5 w-5 shrink-0" />
        <div>
          <b>Metodologi.</b> PSAK 71 paragraf 5.5.15 mengizinkan pendekatan sederhana untuk piutang usaha tanpa komponen pendanaan signifikan: cadangan diukur sebesar ECL sepanjang umur (lifetime ECL). Loss rate historis per bucket diturunkan dari analisis roll-rate/net flow 3-5 tahun terakhir, lalu disesuaikan dengan informasi forward-looking. Customer dengan bukti objektif gagal bayar (credit-impaired, mis. diblokir/restrukturisasi) dinilai secara individual.
        </div>
      </div>
      {node}
    </div>
  );
}

function Journal({ adj }: { adj: number }) {
  const a = Math.abs(Math.round(adj));
  const rows = adj >= 0
    ? [["Beban Kerugian Penurunan Nilai Piutang", a, 0], ["   Cadangan Kerugian Penurunan Nilai (CKPN)", 0, a]]
    : [["Cadangan Kerugian Penurunan Nilai (CKPN)", a, 0], ["   Pemulihan Kerugian Penurunan Nilai", 0, a]];
  return (
    <table className="w-full text-sm">
      <thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-1 text-left">Akun</th><th className="py-1 text-right">Debit</th><th className="py-1 text-right">Kredit</th></tr></thead>
      <tbody>{rows.map(([n, d, k]) => (
        <tr key={String(n)} className="border-t border-slate-100"><td className="whitespace-pre py-2">{n}</td><td className="py-2 text-right tabular-nums">{d ? fmtIDR(Number(d)) : "-"}</td><td className="py-2 text-right tabular-nums">{k ? fmtIDR(Number(k)) : "-"}</td></tr>
      ))}</tbody>
    </table>
  );
}
