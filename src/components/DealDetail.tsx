"use client";
import { Badge, Card, KV } from "./ui";
import { StatusBadge } from "./status";
import { GENDER_LABEL, KIND_LABEL, durationUnit } from "@/lib/kinds";
import type { Deal } from "@/lib/types";
import { fmtDate } from "@/lib/format";

/** Status pengajuan yang ditampilkan ke pelanggan (tahapan internal disederhanakan) */
export const STAGE_TEXT: Record<Deal["stage"], string> = {
  submitted: "Sedang direview",
  confirmed: "Disetujui, penawaran sedang disiapkan",
  quoted: "Penawaran dikirim, menunggu keputusan Anda",
  won: "Penawaran diterima",
  lost: "Penawaran ditolak",
  rejected: "Pengajuan ditolak",
  cancelled: "Dibatalkan oleh Anda",
};

/** Isi detail pengajuan: info, daftar kebutuhan, catatan dan riwayat */
export function DealDetail({ deal }: { deal: Deal }) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <KV label="Tanggal Pengajuan">{fmtDate(deal.date)}</KV>
        <KV label="Status"><StatusBadge status={deal.stage} /></KV>
        <KV label="Keterangan">{STAGE_TEXT[deal.stage]}</KV>
      </div>
      <Card title="Kebutuhan" bodyClass="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase text-slate-500"><tr><th className="p-2 text-left">Jenis</th><th className="p-2 text-left">Tipe / Spesifikasi</th><th className="p-2 text-right">Qty</th><th className="p-2 text-left">Tgl Kebutuhan</th><th className="p-2 text-right">Durasi</th><th className="p-2 text-left">Lokasi</th></tr></thead>
            <tbody>{deal.items.map((it) => (
              <tr key={it.id} className="border-t border-slate-100">
                <td className="p-2"><Badge tone={it.kind === "unit" ? "brand" : it.kind === "driver" ? "violet" : "amber"}>{KIND_LABEL[it.kind]}</Badge></td>
                <td className="p-2">{it.unitType}<div className="text-xs text-slate-500">{[it.brand, it.kind === "driver" && it.gender ? GENDER_LABEL[it.gender] : ""].filter(Boolean).join(" · ")}</div></td>
                <td className="p-2 text-right">{it.qty}</td>
                <td className="p-2 whitespace-nowrap">{it.needDate ? fmtDate(it.needDate) : "-"}</td>
                <td className="p-2 text-right whitespace-nowrap">{it.duration} {durationUnit(it.kind)}</td>
                <td className="p-2 text-xs">{it.location || "-"}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </Card>
      {deal.note && <div className="rounded-lg border border-slate-200 p-3 text-sm"><span className="text-slate-500">Catatan: </span>{deal.note}</div>}
      {deal.stage === "rejected" && deal.reviewNote && <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800"><b>Alasan:</b> {deal.reviewNote}</div>}
      <Card title="Riwayat" bodyClass="p-0">
        <ol className="relative ml-5 border-l border-slate-200 py-3">
          {deal.history.map((h, i) => (
            <li key={i} className="mb-3 ml-4">
              <span className="absolute -left-1.5 mt-1.5 h-3 w-3 rounded-full border-2 border-white bg-brand-500" />
              <div className="text-sm font-medium text-slate-800">{h.action}</div>
              <div className="text-xs text-slate-500">{fmtDate(h.date)}{h.note ? ` · ${h.note}` : ""}</div>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
