"use client";
import { useEffect, useMemo, useState } from "react";
import { Calculator, Pencil, Plus, Trash2, Wand2 } from "lucide-react";
import { Badge, Button, Card, DataTable, Field, IconButton, Input, Modal, NumberInput, PageHeader, Select, toast } from "@/components/ui";
import { Flow } from "@/components/Flow";
import { useLookup, useStore } from "@/lib/store";
import { useQueryParam } from "@/lib/useQueryParam";
import { useStaggerIn } from "@/lib/anim";
import { costPrice, costTotal } from "@/lib/ar";
import type { CostCategory, CostStructure } from "@/lib/types";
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

export default function CostStructurePage() {
  const ref = useStaggerIn<HTMLDivElement>();
  const { costStructures, quotations, upsert, remove, patch } = useStore();
  const lk = useLookup();
  const qParam = useQueryParam("q");
  const [qId, setQId] = useState("");
  const [edit, setEdit] = useState<CostStructure | null>(null);

  useEffect(() => { if (qParam) setQId(qParam); }, [qParam]);

  const q = quotations.find((x) => x.id === qId);
  const rows = useMemo(() => [...(qId ? costStructures.filter((c) => c.quotationId === qId) : costStructures)].reverse(), [costStructures, qId]);

  const blank = (quotationId: string, itemId: string): CostStructure => {
    const it = quotations.find((x) => x.id === quotationId)?.items.find((i) => i.id === itemId);
    return {
      id: uid(), no: nextNo("CST", costStructures), quotationId, quotationItemId: itemId, date: todayISO(), marginPct: 15, note: "",
      lines: [
        { id: uid(), category: "depresiasi", name: "Depresiasi unit", amount: 0 },
        ...(it?.withDriver ? [{ id: uid(), category: "driver" as const, name: "Gaji & tunjangan driver", amount: 7_200_000 }] : []),
        { id: uid(), category: "maintenance", name: "Servis berkala & ban", amount: 650_000 },
        { id: uid(), category: "asuransi", name: "Asuransi all risk", amount: 0 },
        { id: uid(), category: "pajak", name: "Pajak STNK & KIR", amount: 250_000 },
        { id: uid(), category: "overhead", name: "Overhead & GPS", amount: 350_000 },
      ],
    };
  };

  const itemOf = (cs: CostStructure) => quotations.find((x) => x.id === cs.quotationId)?.items.find((i) => i.id === cs.quotationItemId);

  const apply = (cs: CostStructure) => {
    const qq = quotations.find((x) => x.id === cs.quotationId);
    if (!qq) return;
    if (qq.status !== "draft") return toast("Harga hanya bisa diterapkan ke penawaran berstatus draft", "error");
    patch("quotations", qq.id, { items: qq.items.map((i) => (i.id === cs.quotationItemId ? { ...i, price: costPrice(cs) } : i)) });
    toast("Harga jual diterapkan ke penawaran");
  };

  return (
    <div ref={ref}>
      <PageHeader icon={Calculator} title="Cost Structure" description="Struktur biaya per unit/bulan untuk menentukan harga jual & margin" />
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
                    onClick={() => setEdit(has ? structuredClone(has) : blank(q.id, it.id))}>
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
          { key: "cost", header: "Total Biaya", align: "right", render: (c) => fmtIDR(costTotal(c)) },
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
              <IconButton icon={Pencil} title="Ubah" onClick={() => setEdit(structuredClone(c))} />
              <IconButton icon={Trash2} title="Hapus" tone="rose" onClick={() => { remove("costStructures", c.id); toast("Dihapus"); }} />
            </div>
          ) },
        ]} />

      <Modal open={!!edit} onClose={() => setEdit(null)} size="lg" title="Cost Structure per Unit / Bulan"
        footer={<><Button variant="secondary" onClick={() => setEdit(null)}>Batal</Button>
          <Button variant="secondary" icon={Wand2} onClick={() => { if (edit) { upsert("costStructures", edit); apply(edit); setEdit(null); } }}>Simpan & Terapkan</Button>
          <Button onClick={() => { if (edit) { upsert("costStructures", edit); toast("Cost structure tersimpan"); setEdit(null); } }}>Simpan</Button></>}>
        {edit && (
          <div className="space-y-4">
            <div className="rounded-lg border border-slate-200">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="p-2 text-left">Kategori</th><th className="p-2 text-left">Komponen</th><th className="w-44 p-2 text-right">Biaya / Bulan</th><th /></tr></thead>
                <tbody>
                  {edit.lines.map((l, i) => (
                    <tr key={l.id} className="border-t border-slate-100">
                      <td className="p-1.5"><Select value={l.category} options={CATS} onChange={(e) => setEdit({ ...edit, lines: edit.lines.map((x, j) => j === i ? { ...x, category: e.target.value as CostCategory } : x) })} /></td>
                      <td className="p-1.5"><Input value={l.name} onChange={(e) => setEdit({ ...edit, lines: edit.lines.map((x, j) => j === i ? { ...x, name: e.target.value } : x) })} /></td>
                      <td className="p-1.5"><NumberInput value={l.amount} onChange={(v) => setEdit({ ...edit, lines: edit.lines.map((x, j) => j === i ? { ...x, amount: v } : x) })} /></td>
                      <td><IconButton icon={Trash2} title="Hapus" tone="rose" onClick={() => setEdit({ ...edit, lines: edit.lines.filter((_, j) => j !== i) })} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="border-t border-slate-100 p-2"><Button size="sm" variant="secondary" icon={Plus} onClick={() => setEdit({ ...edit, lines: [...edit.lines, { id: uid(), category: "lainnya", name: "", amount: 0 }] })}>Tambah Komponen</Button></div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Target Margin (%)"><NumberInput value={edit.marginPct} onChange={(v) => setEdit({ ...edit, marginPct: Math.min(90, v) })} /></Field>
              <div className="rounded-lg bg-slate-50 p-3"><div className="text-[11px] font-semibold uppercase text-slate-500">Total Biaya</div><div className="text-lg font-bold">{fmtIDR(costTotal(edit))}</div></div>
              <div className="rounded-lg bg-brand-50 p-3"><div className="text-[11px] font-semibold uppercase text-brand-600">Harga Jual Saran</div><div className="text-lg font-bold text-brand-700">{fmtIDR(costPrice(edit))}</div></div>
            </div>
            <div className="flex h-3 overflow-hidden rounded-full bg-slate-100">
              {edit.lines.map((l, i) => (
                <div key={l.id} title={`${l.name}: ${fmtIDR(l.amount)}`} style={{ width: `${(l.amount / (costPrice(edit) || 1)) * 100}%`, background: ["#4f46e5", "#0891b2", "#d97706", "#16a34a", "#db2777", "#7c3aed", "#64748b"][i % 7] }} />
              ))}
              <div className="bg-emerald-300" style={{ width: `${edit.marginPct}%` }} title="Margin" />
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
