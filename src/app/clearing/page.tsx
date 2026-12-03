"use client";
import { useMemo, useState } from "react";
import { CircleCheckBig, Eraser, FileX2 } from "lucide-react";
import { Button, Card, DataTable, Field, NumberInput, PageHeader, Stat, Tabs, toast, useConfirm } from "@/components/ui";
import { StatusBadge } from "@/components/status";
import { Flow } from "@/components/Flow";
import { useInvoiceViews, useLookup, useStore } from "@/lib/store";
import { useStaggerIn } from "@/lib/anim";
import type { InvoiceView } from "@/lib/ar";
import { fmtCompact, fmtDate, fmtIDR, todayISO } from "@/lib/format";

export default function ClearingPage() {
  const [tab, setTab] = useState<"ready" | "diff" | "bad" | "history">("ready");
  const ref = useStaggerIn<HTMLDivElement>([tab]);
  const { invoices, patch } = useStore();
  const views = useInvoiceViews();
  const lk = useLookup();
  const [tol, setTol] = useState(10_000);
  const [sel, setSel] = useState<Set<string>>(new Set());
  const { ask, node } = useConfirm();

  const ready = views.filter((v) => v.displayStatus === "paid");
  const diff = views.filter((v) => v.status === "posted" && v.outstanding > 0 && v.outstanding <= tol);
  const bad = views.filter((v) => v.status === "posted" && v.outstanding > tol && (v.daysOverdue > 365 || lk.customer.get(v.customerId)?.status === "blocked"));
  const history = useMemo(() => views.filter((v) => v.clearedAt).sort((a, b) => (b.clearedAt ?? "").localeCompare(a.clearedAt ?? "")), [views]);

  let seq = invoices.filter((i) => i.clearingNo?.startsWith(`CLR/${todayISO().slice(0, 7).replace("-", "")}`)).length;
  const clearNo = () => `CLR/${todayISO().slice(0, 7).replace("-", "")}/${String(++seq).padStart(4, "0")}`;

  const clear = async (list: InvoiceView[], writeOff: boolean, title: string, needReason = false) => {
    if (!list.length) return toast("Pilih invoice terlebih dahulu", "error");
    const total = list.reduce((s, v) => s + v.outstanding, 0);
    const r = await ask(title, <>{list.length} invoice akan di-clear.{writeOff && <> Total write-off <b>{fmtIDR(total)}</b> (Dr Cadangan Kerugian Penurunan Nilai / Beban, Cr Piutang Usaha).</>}</>, { tone: writeOff ? "warning" : "success", withReason: needReason });
    if (!r) return;
    for (const v of list) {
      patch("invoices", v.id, {
        clearedAt: todayISO(),
        clearingNo: clearNo(),
        ...(writeOff ? { writeOff: (v.writeOff || 0) + v.outstanding, note: `${v.note}\nWrite-off: ${needReason ? r : "selisih kecil"}`.trim() } : {}),
      });
    }
    setSel(new Set());
    toast(`${list.length} invoice berhasil di-clear`);
  };

  const rows = tab === "ready" ? ready : tab === "diff" ? diff : tab === "bad" ? bad : history;
  const selectable = tab !== "history";
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });

  return (
    <div ref={ref}>
      <PageHeader icon={CircleCheckBig} title="Pelunasan & Clear AR" description="Clearing piutang lunas, write-off selisih & piutang tak tertagih" />
      <Flow active="/clearing" />
      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat icon={CircleCheckBig} label="Siap Di-clear" value={ready.length} format={(n) => `${Math.round(n)} invoice`} tone="emerald" />
        <Stat icon={Eraser} label="Selisih Kecil" value={diff.reduce((s, v) => s + v.outstanding, 0)} format={fmtIDR} tone="amber" hint={`${diff.length} invoice ≤ ${fmtIDR(tol)}`} />
        <Stat icon={FileX2} label="Kandidat Write-off" value={bad.reduce((s, v) => s + v.outstanding, 0)} format={fmtCompact} tone="rose" hint="> 365 hari / customer diblokir" />
        <Stat icon={CircleCheckBig} label="Cleared (bulan ini)" value={history.filter((v) => v.clearedAt?.startsWith(todayISO().slice(0, 7))).length} format={(n) => `${Math.round(n)} invoice`} />
      </div>
      {tab === "diff" && (
        <Card className="mb-4"><Field label="Toleransi selisih pembulatan (Rp)" className="max-w-xs"><NumberInput value={tol} onChange={setTol} /></Field></Card>
      )}
      <DataTable rows={rows} search={(v) => `${v.no} ${lk.customer.get(v.customerId)?.name}`}
        toolbar={<>
          <Tabs value={tab} onChange={(t) => { setTab(t); setSel(new Set()); }} tabs={[
            { value: "ready", label: "Lunas - Siap Clear", count: ready.length },
            { value: "diff", label: "Selisih Kecil", count: diff.length },
            { value: "bad", label: "Write-off", count: bad.length },
            { value: "history", label: "Riwayat Clearing" },
          ]} />
          {tab === "ready" && <Button size="sm" variant="success" icon={CircleCheckBig} onClick={() => clear(ready.filter((v) => sel.has(v.id)), false, "Clear AR")}>Clear Terpilih ({sel.size})</Button>}
          {tab === "diff" && <Button size="sm" variant="warning" icon={Eraser} onClick={() => clear(diff.filter((v) => sel.has(v.id)), true, "Write-off selisih & clear")}>Write-off & Clear ({sel.size})</Button>}
          {tab === "bad" && <Button size="sm" variant="danger" icon={FileX2} onClick={() => clear(bad.filter((v) => sel.has(v.id)), true, "Write-off piutang tak tertagih", true)}>Write-off ({sel.size})</Button>}
        </>}
        columns={[
          ...(selectable ? [{
            key: "sel",
            header: <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={rows.length > 0 && rows.every((r) => sel.has(r.id))} onChange={(e) => setSel(e.target.checked ? new Set(rows.map((r) => r.id)) : new Set())} />,
            render: (v: InvoiceView) => <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={sel.has(v.id)} onChange={() => toggle(v.id)} />,
          }] : []),
          { key: "no", header: "No. Invoice", render: (v) => <span className="font-mono text-xs font-semibold">{v.no}</span> },
          { key: "c", header: "Customer", render: (v) => lk.customer.get(v.customerId)?.name },
          { key: "d", header: "Jatuh Tempo", render: (v) => fmtDate(v.dueDate) },
          { key: "t", header: "Total", align: "right", render: (v) => fmtIDR(v.total) },
          { key: "p", header: "Dibayar", align: "right", render: (v) => fmtIDR(v.paid) },
          { key: "r", header: "Retur", align: "right", render: (v) => fmtIDR(v.returned) },
          tab === "history"
            ? { key: "w", header: "Write-off", align: "right", render: (v: InvoiceView) => fmtIDR(v.writeOff) }
            : { key: "o", header: "Sisa", align: "right", render: (v: InvoiceView) => <b>{fmtIDR(v.outstanding)}</b> },
          ...(tab === "history" ? [
            { key: "cn", header: "No. Clearing", render: (v: InvoiceView) => <div className="text-xs"><div className="font-mono">{v.clearingNo}</div><div className="text-slate-500">{fmtDate(v.clearedAt)}</div></div> },
          ] : [{ key: "s", header: "Status", render: (v: InvoiceView) => <StatusBadge status={v.displayStatus} /> }]),
        ]} />
      {node}
    </div>
  );
}
