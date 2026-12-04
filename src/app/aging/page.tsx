"use client";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CalendarClock, Download } from "lucide-react";
import { Button, Card, DataTable, Field, Input, Modal, PageHeader, Select, Stat, toast } from "@/components/ui";
import { StatusBadge } from "@/components/status";
import { useInvoiceViews, useLookup, useStore } from "@/lib/store";
import { useStaggerIn } from "@/lib/anim";
import { BUCKETS, agingByCustomer, bucketTotals, type AgingRow } from "@/lib/ar";
import { AXIS, TOOLTIP_STYLE, GRID, SEQ, csvDownload } from "@/lib/chart";
import { fmtCompact, fmtDate, fmtIDR, todayISO, fmtAxis } from "@/lib/format";

export default function AgingPage() {
  const ref = useStaggerIn<HTMLDivElement>();
  const [asOf, setAsOf] = useState(todayISO());
  const [seg, setSeg] = useState("");
  const [detail, setDetail] = useState<string | null>(null);
  const { segments } = useStore();
  const lk = useLookup();
  const all = useInvoiceViews(asOf);
  const views = useMemo(() => all.filter((v) => v.date <= asOf && (!seg || v.segmentId === seg)), [all, asOf, seg]);
  const rows = useMemo(() => agingByCustomer(views).map((r) => ({ ...r, id: r.customerId })), [views]);
  const totals = bucketTotals(views);
  const grand = rows.reduce((s, r) => s + r.total, 0);
  const overdue = grand - totals.current;
  const chart = BUCKETS.map((b) => ({ name: b.label, value: totals[b.key] }));

  const exportCsv = () => {
    csvDownload(`aging-ar-${asOf}.csv`, [
      ["Customer", "Segmen", ...BUCKETS.map((b) => b.label), "Total"],
      ...rows.map((r) => [lk.customer.get(r.customerId)?.name ?? "", lk.segment.get(lk.customer.get(r.customerId)?.segmentId ?? "")?.code ?? "", ...BUCKETS.map((b) => r[b.key]), r.total]),
      ["TOTAL", "", ...BUCKETS.map((b) => totals[b.key]), grand],
    ]);
    toast("File CSV diunduh");
  };

  return (
    <div ref={ref}>
      <PageHeader icon={CalendarClock} title="Aging AR" description="Umur piutang berdasarkan hari lewat jatuh tempo"
        actions={<Button variant="secondary" icon={Download} onClick={exportCsv}>Export CSV</Button>} />
      <Card className="mb-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Posisi per tanggal"><Input type="date" value={asOf} onChange={(e) => setAsOf(e.target.value || todayISO())} /></Field>
          <Field label="Segmen / Bisnis Area"><Select value={seg} placeholder="Semua segmen" options={segments.map((s) => ({ value: s.id, label: s.name }))} onChange={(e) => setSeg(e.target.value)} /></Field>
        </div>
      </Card>
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={CalendarClock} label="Total Piutang" value={grand} format={fmtCompact} />
        <Stat icon={CalendarClock} label="Belum Jatuh Tempo" value={totals.current} format={fmtCompact} tone="emerald" />
        <Stat icon={CalendarClock} label="Lewat Jatuh Tempo" value={overdue} format={fmtCompact} tone="rose" hint={`${grand ? ((overdue / grand) * 100).toFixed(1) : 0}% dari total`} />
        <Stat icon={CalendarClock} label="> 90 Hari" value={totals.d91_180 + totals.d181_365 + totals.d365} format={fmtCompact} tone="amber" />
      </div>
      <Card title="Distribusi Umur Piutang" subtitle="Outstanding per bucket umur (Rp)" className="mb-5">
        <div className="h-64">
          <ResponsiveContainer>
            <BarChart data={chart} margin={{ top: 16, right: 8, left: 8, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={GRID} />
              <XAxis dataKey="name" tick={AXIS} axisLine={false} tickLine={false} />
              <YAxis tick={AXIS} axisLine={false} tickLine={false} tickFormatter={fmtAxis} width={56} />
              <Tooltip {...TOOLTIP_STYLE} formatter={(v) => [fmtIDR(Number(v)), "Outstanding"]} />
              <Bar dataKey="value" fill={SEQ} radius={[4, 4, 0, 0]} maxBarSize={56} animationDuration={900} label={{ position: "top", fontSize: 10, fill: "#475569", formatter: (v: unknown) => (Number(v) ? fmtCompact(Number(v)).replace("Rp ", "") : "") }} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <DataTable<AgingRow & { id: string }> rows={rows} pageSize={15} showFooter search={(r) => lk.customer.get(r.customerId)?.name ?? ""} onRowClick={(r) => setDetail(r.customerId)}
        columns={[
          { key: "c", header: "Customer", render: (r) => <div><div className="font-medium">{lk.customer.get(r.customerId)?.name}</div><div className="text-xs text-slate-500">{lk.segment.get(lk.customer.get(r.customerId)?.segmentId ?? "")?.code} &middot; NET {lk.customer.get(r.customerId)?.termDays}</div></div>, footer: "TOTAL" },
          ...BUCKETS.map((b) => ({
            key: b.key, header: b.label, align: "right" as const,
            render: (r: AgingRow) => r[b.key] ? <span className={b.key === "current" ? "" : b.key === "d1_30" ? "text-amber-700" : "font-semibold text-rose-700"}>{fmtCompact(r[b.key]).replace("Rp ", "")}</span> : <span className="text-slate-300">-</span>,
            footer: fmtCompact(totals[b.key]).replace("Rp ", ""),
          })),
          { key: "t", header: "Total", align: "right", render: (r) => <b>{fmtIDR(r.total)}</b>, footer: fmtIDR(grand) },
          { key: "p", header: "%", align: "right", render: (r) => `${grand ? ((r.total / grand) * 100).toFixed(1) : 0}%`, footer: "100%" },
        ]} />
      <p className="mt-2 text-xs text-slate-500">Klik baris untuk melihat rincian invoice per customer. Nilai dalam Jt/M (juta/miliar).</p>
      <Modal open={!!detail} onClose={() => setDetail(null)} size="lg" title={`Rincian Aging - ${lk.customer.get(detail ?? "")?.name ?? ""}`}>
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="p-2 text-left">Invoice</th><th className="p-2 text-left">Jatuh Tempo</th><th className="p-2 text-right">Hari</th><th className="p-2 text-left">Bucket</th><th className="p-2 text-right">Outstanding</th><th className="p-2">Status</th></tr></thead>
          <tbody>{views.filter((v) => v.customerId === detail && v.outstanding > 0).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).map((v) => (
            <tr key={v.id} className="border-t"><td className="p-2 font-mono text-xs">{v.no}</td><td className="p-2">{fmtDate(v.dueDate)}</td><td className="p-2 text-right">{Math.max(0, v.daysOverdue)}</td><td className="p-2 text-xs">{BUCKETS.find((b) => b.key === v.bucket)?.label}</td><td className="p-2 text-right">{fmtIDR(v.outstanding)}</td><td className="p-2 text-center"><StatusBadge status={v.displayStatus} /></td></tr>
          ))}</tbody>
        </table>
      </Modal>
    </div>
  );
}
