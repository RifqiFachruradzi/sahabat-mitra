"use client";
import { Plus, Trash2 } from "lucide-react";
import { Button, IconButton, NumberInput, Select } from "./ui";
import { UNIT_TYPES } from "@/lib/options";
import { KIND_OPTIONS, durationUnit } from "@/lib/kinds";
import type { ItemKind } from "@/lib/types";
import { fmtIDR, uid } from "@/lib/format";

export interface EditableItem {
  id: string;
  kind?: ItemKind;
  unitType: string;
  qty: number;
  price: number;
  withDriver?: boolean;
  /** Penawaran: durasi (bulan; hari untuk rental harian) */
  months?: number;
  /** Kontrak: jumlah hari rental harian */
  days?: number;
}

/** mode quotation: subtotal = qty × harga × durasi; mode contract: nilai per bulan (harian: qty × harga × hari) */
export function ItemsEditor<T extends EditableItem>({
  items,
  onChange,
  mode = "contract",
}: {
  items: T[];
  onChange: (items: T[]) => void;
  mode?: "quotation" | "contract";
}) {
  const set = (i: number, p: Partial<T>) => onChange(items.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const dur = (x: T) => (mode === "quotation" ? x.months ?? 1 : x.kind === "daily" ? x.days ?? 1 : 1);
  const total = items.reduce((s, x) => s + x.qty * x.price * dur(x), 0);
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200">
      <table className="w-full min-w-[760px] text-sm">
        <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-3 py-2 text-left">Jenis</th>
            <th className="px-3 py-2 text-left">Tipe Unit</th>
            <th className="w-20 px-3 py-2 text-right">Qty</th>
            <th className="w-28 px-3 py-2 text-right">{mode === "quotation" ? "Durasi" : "Hari"}</th>
            <th className="w-40 px-3 py-2 text-right">Harga</th>
            <th className="px-3 py-2 text-right">{mode === "quotation" ? "Subtotal" : "Nilai"}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {items.map((it, i) => {
            const kind = it.kind ?? "unit";
            return (
              <tr key={it.id} className="border-t border-slate-100">
                <td className="w-40 px-3 py-1.5">
                  <Select value={kind} options={KIND_OPTIONS} onChange={(e) => {
                    const k = e.target.value as ItemKind;
                    set(i, { kind: k, unitType: k === "driver" ? "Driver" : it.unitType === "Driver" ? UNIT_TYPES[0] : it.unitType, withDriver: false } as Partial<T>);
                  }} />
                </td>
                <td className="px-3 py-1.5">
                  {kind === "driver" ? <div className="px-3 text-slate-400">Driver</div>
                    : <Select value={it.unitType} options={UNIT_TYPES.map((t) => ({ value: t, label: t }))} onChange={(e) => set(i, { unitType: e.target.value } as Partial<T>)} />}
                </td>
                <td className="px-3 py-1.5"><NumberInput value={it.qty} onChange={(v) => set(i, { qty: v } as Partial<T>)} /></td>
                <td className="px-3 py-1.5">
                  {mode === "quotation" ? (
                    <div className="flex items-center gap-1"><NumberInput value={it.months ?? 12} onChange={(v) => set(i, { months: v } as Partial<T>)} /><span className="text-xs text-slate-500">{durationUnit(kind)}</span></div>
                  ) : kind === "daily" ? (
                    <NumberInput value={it.days ?? 1} onChange={(v) => set(i, { days: v } as Partial<T>)} />
                  ) : <div className="text-right text-slate-300">-</div>}
                </td>
                <td className="px-3 py-1.5">
                  <NumberInput value={it.price} onChange={(v) => set(i, { price: v } as Partial<T>)} />
                  <div className="mt-0.5 text-right text-[10px] text-slate-400">per {kind === "daily" ? "hari" : "bulan"}</div>
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums">{fmtIDR(it.qty * it.price * dur(it))}</td>
                <td className="px-1"><IconButton icon={Trash2} title="Hapus baris" tone="rose" onClick={() => onChange(items.filter((_, j) => j !== i))} /></td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="border-t border-slate-200 bg-slate-50">
            <td colSpan={5} className="px-3 py-2">
              <Button size="sm" variant="secondary" icon={Plus} onClick={() => onChange([...items, { id: uid(), kind: "unit", unitType: UNIT_TYPES[0], qty: 1, price: 0, months: 12 } as T])}>
                Tambah Baris
              </Button>
            </td>
            <td className="px-3 py-2 text-right font-semibold tabular-nums">{fmtIDR(total)}</td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
