"use client";
import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { BarChart3 } from "lucide-react";
import { Card, DataTable, PageHeader } from "@/components/ui";
import { useInvoiceViews, useStore } from "@/lib/store";
import { useStaggerIn } from "@/lib/anim";
import { contractMonthly, computeEcl } from "@/lib/ar";
import { AXIS, GRID, SERIES } from "@/lib/chart";
import { fmtCompact, fmtIDR, todayISO, fmtAxis } from "@/lib/format";

export default function SegmentReportPage() {
  const ref = useStaggerIn<HTMLDivElement>();
  const { segments, customers, contracts, units, ecl } = useStore();
  const views = useInvoiceViews();
  const year = todayISO().slice(0, 4);
  const rows = useMemo(() => segments.map((s) => {
    const v = views.filter((x) => x.segmentId === s.id);
    const ctr = contracts.filter((k) => k.segmentId === s.id && k.status === "active");
    const out = v.reduce((a, x) => a + x.outstanding, 0);
    const overdue = v.filter((x) => x.daysOverdue > 0).reduce((a, x) => a + x.outstanding, 0);
    return {
      id: s.id, s,
      customers: customers.filter((c) => c.segmentId === s.id && c.status === "active").length,
      contracts: ctr.length,
      units: units.filter((u) => ctr.some((k) => k.id === u.contractId)).length,
      mrr: ctr.reduce((a, k) => a + contractMonthly(k), 0),
      revenueYtd: v.filter((x) => x.status === "posted" && x.date.startsWith(year)).reduce((a, x) => a + x.subtotal, 0),
      out, overdue, current: out - overdue,
      ecl: computeEcl(v, ecl).total,
    };
  }), [segments, views, contracts, customers, units, ecl, year]);
  const T = (k: keyof (typeof rows)[number]) => rows.reduce((a, r) => a + (r[k] as number), 0);

  return (
    <div ref={ref}>
      <PageHeader icon={BarChart3} title="Analisa Segmen / Bisnis Area" description="Kinerja pendapatan, piutang & risiko kredit per bisnis area" />
      <Card title="Komposisi Piutang per Segmen" subtitle="Belum jatuh tempo vs lewat jatuh tempo (Rp)" className="mb-5">
        <div className="h-72">
          <ResponsiveContainer>
            <BarChart data={rows.map((r) => ({ name: r.s.code, "Belum Jatuh Tempo": r.current, "Lewat Jatuh Tempo": r.overdue }))} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey="name" tick={AXIS} axisLine={false} tickLine={false} />
              <YAxis tick={AXIS} axisLine={false} tickLine={false} tickFormatter={fmtAxis} width={56} />
              <Tooltip cursor={{ fill: "#f1f5f9" }} formatter={(v, n) => [fmtIDR(Number(v)), n]} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Belum Jatuh Tempo" stackId="a" fill={SERIES[0]} stroke="#fff" strokeWidth={2} maxBarSize={56} />
              <Bar dataKey="Lewat Jatuh Tempo" stackId="a" fill={SERIES[1]} stroke="#fff" strokeWidth={2} radius={[4, 4, 0, 0]} maxBarSize={56} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <DataTable rows={rows} showFooter pageSize={20}
        columns={[
          { key: "s", header: "Segmen", render: (r) => <div className="flex items-center gap-2"><span className="h-3 w-3 rounded" style={{ background: r.s.color }} /><div><div className="font-medium">{r.s.name}</div><div className="text-xs text-slate-500">{r.s.code}</div></div></div>, footer: "TOTAL" },
          { key: "c", header: "Customer", align: "right", render: (r) => r.customers, footer: T("customers") },
          { key: "k", header: "Kontrak", align: "right", render: (r) => r.contracts, footer: T("contracts") },
          { key: "u", header: "Unit", align: "right", render: (r) => r.units, footer: T("units") },
          { key: "m", header: "Nilai Kontrak/Bln", align: "right", render: (r) => fmtCompact(r.mrr), footer: fmtCompact(T("mrr")) },
          { key: "r", header: `Pendapatan ${year}`, align: "right", render: (r) => fmtCompact(r.revenueYtd), footer: fmtCompact(T("revenueYtd")) },
          { key: "o", header: "Outstanding", align: "right", render: (r) => fmtCompact(r.out), footer: fmtCompact(T("out")) },
          { key: "od", header: "Overdue %", align: "right", render: (r) => `${r.out ? ((r.overdue / r.out) * 100).toFixed(1) : 0}%`, footer: `${T("out") ? ((T("overdue") / T("out")) * 100).toFixed(1) : 0}%` },
          { key: "e", header: "ECL", align: "right", render: (r) => fmtCompact(r.ecl), footer: fmtCompact(T("ecl")) },
        ]} />
    </div>
  );
}
