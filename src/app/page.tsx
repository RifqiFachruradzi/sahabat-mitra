"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, ArrowRight, Banknote, CarFront, Clock, FileSignature, Gauge, Handshake, LayoutDashboard, ShieldAlert, Wallet } from "lucide-react";
import { Card, PageHeader, Stat } from "@/components/ui";
import { Flow } from "@/components/Flow";
import { StatusBadge } from "@/components/status";
import { useInvoiceViews, useLookup, useStore } from "@/lib/store";
import { animateBars, useStaggerIn } from "@/lib/anim";
import { BUCKETS, agingByCustomer, bucketTotals, computeEcl, contractMonthly, dso } from "@/lib/ar";
import { AXIS, GRID, SEQ, SERIES } from "@/lib/chart";
import { addMonths, fmtCompact, fmtDate, fmtIDR, fmtPeriod, todayISO, fmtAxis } from "@/lib/format";

export default function Dashboard() {
  const ref = useStaggerIn<HTMLDivElement>();
  const { payments, contracts, units, deals, segments, ecl, eclPostings, customers } = useStore();
  const views = useInvoiceViews();
  const lk = useLookup();
  const today = todayISO();
  const month = today.slice(0, 7);

  const totalAR = views.reduce((s, v) => s + v.outstanding, 0);
  const overdue = views.filter((v) => v.daysOverdue > 0).reduce((s, v) => s + v.outstanding, 0);
  const collected = payments.filter((p) => p.date.startsWith(month)).reduce((s, p) => s + p.amount, 0);
  const eclRes = computeEcl(views, ecl);
  const totals = bucketTotals(views);
  const activeK = contracts.filter((k) => k.status === "active");
  const util = units.length ? (units.filter((u) => u.status === "deployed").length / units.length) * 100 : 0;
  const pipeline = deals.filter((d) => ["lead", "qualified", "negotiation"].includes(d.stage));

  const monthly = useMemo(() => {
    const out = [];
    for (let i = 11; i >= 0; i--) {
      const p = addMonths(month + "-01", -i).slice(0, 7);
      out.push({
        name: fmtPeriod(p),
        Penagihan: views.filter((v) => v.status === "posted" && v.period === p).reduce((s, v) => s + v.total, 0),
        Penerimaan: payments.filter((x) => x.date.startsWith(p)).reduce((s, x) => s + x.amount, 0),
      });
    }
    return out;
  }, [views, payments, month]);

  const segRows = segments.map((s) => ({ s, v: views.filter((x) => x.segmentId === s.id).reduce((a, x) => a + x.outstanding, 0) })).sort((a, b) => b.v - a.v);
  const segMax = Math.max(1, ...segRows.map((r) => r.v));
  const bucketMax = Math.max(1, ...BUCKETS.map((b) => totals[b.key]));
  const topOverdue = agingByCustomer(views.filter((v) => v.daysOverdue > 0)).slice(0, 5);
  const dueSoon = views.filter((v) => v.outstanding > 0 && v.daysOverdue <= 0 && v.daysOverdue >= -14).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 5);
  const pendingCust = customers.filter((c) => c.status === "pending").length;

  const barsRef = useRef<HTMLDivElement>(null);
  useEffect(() => { animateBars(barsRef.current); }, [totalAR]);

  return (
    <div ref={ref}>
      <PageHeader icon={LayoutDashboard} title="Dashboard Account Receivable" description={`Ringkasan posisi piutang per ${fmtDate(today)}`} />
      <Flow />
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={Wallet} label="Total Piutang" value={totalAR} format={fmtCompact} hint={`${views.filter((v) => v.outstanding > 0).length} invoice outstanding`} />
        <Stat icon={AlertTriangle} label="Lewat Jatuh Tempo" value={overdue} format={fmtCompact} tone="rose" hint={`${totalAR ? ((overdue / totalAR) * 100).toFixed(1) : 0}% dari total piutang`} />
        <Stat icon={Banknote} label="Penerimaan Bulan Ini" value={collected} format={fmtCompact} tone="emerald" hint={`${payments.filter((p) => p.date.startsWith(month)).length} transaksi`} />
        <Stat icon={Gauge} label="DSO" value={dso(views)} format={(v) => `${v.toFixed(0)} hari`} tone="sky" hint="Days Sales Outstanding (90 hari)" />
        <Stat icon={ShieldAlert} label="Cadangan ECL (PSAK 71)" value={eclRes.total} format={fmtCompact} tone="amber" hint={eclPostings.length ? `Terposting ${fmtCompact(eclPostings[eclPostings.length - 1].required)}` : "Belum diposting"} />
        <Stat icon={FileSignature} label="Kontrak Aktif" value={activeK.length} format={(v) => `${Math.round(v)}`} tone="violet" hint={`Nilai ${fmtCompact(activeK.reduce((s, k) => s + contractMonthly(k), 0))}/bulan`} />
        <Stat icon={CarFront} label="Utilisasi Unit" value={util} format={(v) => `${v.toFixed(0)}%`} tone="brand" hint={`${units.filter((u) => u.status === "deployed").length} dari ${units.length} unit deployed`} />
        <Stat icon={Handshake} label="Pipeline Prospect" value={pipeline.reduce((s, d) => s + d.estValue, 0)} format={fmtCompact} tone="sky" hint={`${pipeline.length} prospek terbuka${pendingCust ? ` · ${pendingCust} customer pending` : ""}`} />
      </div>

      <div className="mb-5 grid gap-5 xl:grid-cols-3">
        <Card title="Penagihan vs Penerimaan" subtitle="12 bulan terakhir (Rp, termasuk PPN)" className="xl:col-span-2">
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={monthly} margin={{ top: 8, right: 8, left: 8, bottom: 0 }} barGap={2}>
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis dataKey="name" tick={AXIS} axisLine={false} tickLine={false} />
                <YAxis tick={AXIS} axisLine={false} tickLine={false} tickFormatter={fmtAxis} width={56} />
                <Tooltip cursor={{ fill: "#f1f5f9" }} formatter={(v, n) => [fmtIDR(Number(v)), n]} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Penagihan" fill={SERIES[0]} radius={[4, 4, 0, 0]} maxBarSize={18} animationDuration={1000} />
                <Bar dataKey="Penerimaan" fill={SERIES[1]} radius={[4, 4, 0, 0]} maxBarSize={18} animationDuration={1000} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card title="Umur Piutang" subtitle="Outstanding per bucket" actions={<Link href="/aging" className="text-xs font-semibold text-brand-600 hover:underline">Detail</Link>}>
          <div ref={barsRef} className="space-y-3">
            {BUCKETS.map((b) => (
              <div key={b.key} title={`${b.label}: ${fmtIDR(totals[b.key])}`}>
                <div className="mb-1 flex justify-between text-xs"><span className="text-slate-600">{b.label}</span><span className="font-semibold tabular-nums text-slate-800">{fmtCompact(totals[b.key])}</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div data-bar={(totals[b.key] / bucketMax) * 100} className="h-full rounded-full" style={{ width: 0, background: SEQ }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <Card title="Piutang per Segmen / Bisnis Area" actions={<Link href="/segment-report" className="text-xs font-semibold text-brand-600 hover:underline">Analisa</Link>}>
          <div className="space-y-3" ref={(el) => { if (el) animateBars(el); }}>
            {segRows.map(({ s, v }) => (
              <div key={s.id}>
                <div className="mb-1 flex justify-between text-xs"><span className="text-slate-600">{s.name}</span><span className="font-semibold tabular-nums text-slate-800">{fmtCompact(v)}</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div data-bar={(v / segMax) * 100} className="h-full rounded-full" style={{ width: 0, background: s.color }} /></div>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Top 5 Customer Jatuh Tempo" bodyClass="p-0" actions={<Link href="/aging" className="text-xs font-semibold text-brand-600 hover:underline">Aging</Link>}>
          <ul className="divide-y divide-slate-100">
            {topOverdue.map((r, i) => (
              <li key={r.customerId} className="flex items-center gap-3 px-5 py-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-rose-50 text-xs font-bold text-rose-600">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-slate-800">{lk.customer.get(r.customerId)?.name}</div>
                  <div className="text-xs text-slate-500">&gt;90 hari: {fmtCompact(r.d91_180 + r.d181_365 + r.d365)}</div>
                </div>
                <span className="text-sm font-bold tabular-nums text-rose-600">{fmtCompact(r.total)}</span>
              </li>
            ))}
            {!topOverdue.length && <li className="p-6 text-center text-sm text-slate-400">Tidak ada piutang jatuh tempo</li>}
          </ul>
        </Card>
        <Card title="Akan Jatuh Tempo (14 hari)" bodyClass="p-0" actions={<Link href="/pembayaran" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline">Terima bayar <ArrowRight className="h-3 w-3" /></Link>}>
          <ul className="divide-y divide-slate-100">
            {dueSoon.map((v) => (
              <li key={v.id} className="flex items-center gap-3 px-5 py-3">
                <Clock className="h-4 w-4 text-amber-500" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-slate-800">{lk.customer.get(v.customerId)?.name}</div>
                  <div className="text-xs text-slate-500">{v.no} &middot; {fmtDate(v.dueDate)}</div>
                </div>
                <div className="text-right"><div className="text-sm font-semibold tabular-nums">{fmtCompact(v.outstanding)}</div><StatusBadge status={v.displayStatus} /></div>
              </li>
            ))}
            {!dueSoon.length && <li className="p-6 text-center text-sm text-slate-400">Tidak ada invoice jatuh tempo dalam 14 hari</li>}
          </ul>
        </Card>
      </div>
    </div>
  );
}
