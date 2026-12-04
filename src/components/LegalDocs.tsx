"use client";
import type { Customer } from "@/lib/types";
import { fmtDate } from "@/lib/format";
import { AttachmentLink } from "./FileField";
import { Card } from "./ui";

/** Ringkasan legalitas customer beserta lampiran */
export function LegalDocs({ c }: { c: Customer }) {
  const rows: [string, string | undefined, Customer["siupFile"]][] = [
    ["SIUP / NIB", c.siupNo, c.siupFile],
    ["NPWP", c.npwp, c.npwpFile],
    ["Akta Pendirian", [c.aktaNo, c.aktaDate && `tgl. ${fmtDate(c.aktaDate)}`].filter(Boolean).join(" · "), c.aktaFile],
  ];
  return (
    <Card title="Legalitas Perusahaan" bodyClass="p-0">
      <table className="w-full text-[13px]">
        <thead className="bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
          <tr><th className="px-4 py-2 text-left font-medium">Dokumen</th><th className="px-4 py-2 text-left font-medium">Nomor</th><th className="px-4 py-2 text-left font-medium">Lampiran</th></tr>
        </thead>
        <tbody>
          {rows.map(([label, no, file]) => (
            <tr key={label} className="border-t border-slate-100">
              <td className="px-4 py-2.5 text-slate-500">{label}</td>
              <td className="px-4 py-2.5 font-medium text-slate-900">{no || "-"}</td>
              <td className="max-w-[260px] px-4 py-2.5"><AttachmentLink a={file} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="grid gap-4 border-t border-slate-100 px-4 py-3 sm:grid-cols-2">
        <div><div className="text-xs text-slate-500">Alamat Sesuai Akta</div><div className="mt-0.5 text-[13px] text-slate-900">{c.aktaAddress || "-"}</div></div>
        <div><div className="text-xs text-slate-500">Alamat Domisili</div><div className="mt-0.5 text-[13px] text-slate-900">{[c.address, c.city].filter(Boolean).join(", ") || "-"}</div></div>
      </div>
    </Card>
  );
}
