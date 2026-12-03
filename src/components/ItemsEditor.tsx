"use client";
import { Plus, Trash2 } from "lucide-react";
import { Button, IconButton, NumberInput, Select } from "./ui";
import { UNIT_TYPES } from "@/lib/options";
import { fmtIDR, uid } from "@/lib/format";

export interface EditableItem {
  id: string;
  unitType: string;
  qty: number;
  price: number;
  withDriver: boolean;
  months?: number;
}

export function ItemsEditor<T extends EditableItem>({
  items,
  onChange,
  withMonths,
}: {
  items: T[];
  onChange: (items: T[]) => void;
  withMonths?: boolean;
}) {
  const set = (i: number, p: Partial<T>) => onChange(items.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const total = items.reduce((s, x) => s + x.qty * x.price * (withMonths ? x.months ?? 1 : 1), 0);
  return (
    <div className="rounded-lg border border-slate-200">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
          <tr>
            <th className="px-3 py-2 text-left">Tipe Unit</th>
            <th className="px-3 py-2 text-center">Driver</th>
            <th className="w-20 px-3 py-2 text-right">Qty</th>
            {withMonths && <th className="w-20 px-3 py-2 text-right">Bulan</th>}
            <th className="w-40 px-3 py-2 text-right">Harga/Unit/Bln</th>
            <th className="px-3 py-2 text-right">Subtotal</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {items.map((it, i) => (
            <tr key={it.id} className="border-t border-slate-100">
              <td className="px-3 py-1.5">
                <Select value={it.unitType} options={UNIT_TYPES.map((t) => ({ value: t, label: t }))} onChange={(e) => set(i, { unitType: e.target.value } as Partial<T>)} />
              </td>
              <td className="px-3 py-1.5 text-center">
                <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={it.withDriver} onChange={(e) => set(i, { withDriver: e.target.checked } as Partial<T>)} />
              </td>
              <td className="px-3 py-1.5"><NumberInput value={it.qty} onChange={(v) => set(i, { qty: v } as Partial<T>)} /></td>
              {withMonths && <td className="px-3 py-1.5"><NumberInput value={it.months ?? 12} onChange={(v) => set(i, { months: v } as Partial<T>)} /></td>}
              <td className="px-3 py-1.5"><NumberInput value={it.price} onChange={(v) => set(i, { price: v } as Partial<T>)} /></td>
              <td className="px-3 py-1.5 text-right tabular-nums">{fmtIDR(it.qty * it.price * (withMonths ? it.months ?? 1 : 1))}</td>
              <td className="px-1"><IconButton icon={Trash2} title="Hapus baris" tone="rose" onClick={() => onChange(items.filter((_, j) => j !== i))} /></td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-slate-200 bg-slate-50">
            <td colSpan={withMonths ? 5 : 4} className="px-3 py-2">
              <Button size="sm" variant="secondary" icon={Plus} onClick={() => onChange([...items, { id: uid(), unitType: UNIT_TYPES[0], qty: 1, price: 0, withDriver: false, months: 12 } as T])}>
                Tambah Baris
              </Button>
            </td>
            <td className="px-3 py-2 text-right font-bold tabular-nums">{fmtIDR(total)}</td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
