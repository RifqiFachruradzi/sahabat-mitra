"use client";
import { useMemo } from "react";
import { Printer } from "lucide-react";
import { Button, Card } from "./ui";
import { useStore } from "@/lib/store";
import { buildLampiran, type LampiranRow } from "@/lib/lampiran";
import type { Contract } from "@/lib/types";
import { fmtDate, fmtIDR } from "@/lib/format";

const COLS = ["No", "Jenis", "Tipe", "Merk / Model · Nama", "No. Polisi", "Driver / Unit", "Area", "Mulai", "Harga Sewa"];
const esc = (v: string) => v.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const priceText = (r: LampiranRow) => `${fmtIDR(r.price)} / ${r.per}`;
const cells = (r: LampiranRow, i: number) => [String(i + 1), r.jenis, r.tipe, r.placed ? r.detail : "Belum ditempatkan", r.plate || "-", r.pair || "-", r.area || "-", r.start ? fmtDate(r.start) : "-", priceText(r)];

/** Lampiran kontrak: daftar unit, tenaga kerja, area dan harga sewa */
export function ContractAttachment({ contract, customerName }: { contract: Contract; customerName?: string }) {
  const { units, drivers, deployments, quotations, deals, settings } = useStore();
  const rows = useMemo(() => buildLampiran(contract, { units, drivers, deployments, quotations, deals }), [contract, units, drivers, deployments, quotations, deals]);
  const monthly = rows.filter((r) => r.per === "bln").reduce((s, r) => s + r.price, 0);
  const daily = rows.filter((r) => r.per === "hari").reduce((s, r) => s + r.price, 0);
  const totalText = `${fmtIDR(monthly)} / bln${daily ? ` + ${fmtIDR(daily)} / hari` : ""}`;

  const print = () => {
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Lampiran Kontrak ${esc(contract.no)}</title>
<style>body{font-family:system-ui,sans-serif;font-size:11px;color:#111;margin:24px}h1{font-size:15px;margin:0 0 2px}p{margin:0 0 2px;color:#444}
table{width:100%;border-collapse:collapse;margin-top:14px}th,td{border:1px solid #bbb;padding:5px 6px;text-align:left;vertical-align:top}th{background:#eee;font-size:10px;text-transform:uppercase}
td.r,th.r{text-align:right}tfoot td{font-weight:600}@page{size:A4 landscape;margin:12mm}</style></head><body>
<h1>Lampiran Kontrak ${esc(contract.no)}</h1>
<p>${esc(settings.companyName)}${customerName ? ` &mdash; ${esc(customerName)}` : ""}</p>
<p>Periode ${esc(fmtDate(contract.startDate))} s/d ${esc(fmtDate(contract.endDate))} · Termin ${contract.termDays} hari</p>
<table><thead><tr>${COLS.map((c, i) => `<th${i === 8 ? ' class="r"' : ""}>${c}</th>`).join("")}</tr></thead><tbody>
${rows.map((r, i) => `<tr>${cells(r, i).map((c, j) => `<td${j === 8 ? ' class="r"' : ""}>${esc(c)}</td>`).join("")}</tr>`).join("")}
</tbody><tfoot><tr><td colspan="8">Total harga sewa</td><td class="r">${esc(totalText)}</td></tr></tfoot></table>
<p style="margin-top:10px">Harga belum termasuk PPN. Dicetak ${esc(fmtDate(new Date().toISOString().slice(0, 10)))}.</p></body></html>`;
    const f = document.createElement("iframe");
    f.style.cssText = "position:fixed;width:0;height:0;border:0;right:0;bottom:0";
    document.body.appendChild(f);
    const doc = f.contentWindow!.document;
    doc.open(); doc.write(html); doc.close();
    setTimeout(() => { f.contentWindow!.focus(); f.contentWindow!.print(); setTimeout(() => f.remove(), 1000); }, 100);
  };

  return (
    <Card title="Lampiran Kontrak" bodyClass="p-0"
      actions={<Button size="sm" variant="secondary" icon={Printer} onClick={print}>Cetak Lampiran</Button>}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
            <tr>{COLS.map((c, i) => <th key={c} className={i === 8 ? "p-2 text-right" : "p-2 text-left"}>{c}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="border-t border-slate-100 align-top">
                <td className="p-2 text-slate-500">{i + 1}</td>
                <td className="p-2 text-xs">{r.jenis}</td>
                <td className="p-2">{r.tipe}</td>
                <td className="p-2">{r.placed ? r.detail : <span className="text-amber-600">Belum ditempatkan</span>}</td>
                <td className="p-2 font-mono text-xs">{r.plate || "-"}</td>
                <td className="p-2">{r.pair || "-"}</td>
                <td className="p-2 text-xs">{r.area || "-"}</td>
                <td className="p-2 whitespace-nowrap text-xs">{r.start ? fmtDate(r.start) : "-"}</td>
                <td className="p-2 whitespace-nowrap text-right tabular-nums">{fmtIDR(r.price)}<span className="text-[10px] text-slate-400"> /{r.per}</span></td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-slate-200 bg-slate-50 font-semibold">
            <tr><td colSpan={8} className="p-2">Total harga sewa ({rows.length} baris)</td><td className="p-2 whitespace-nowrap text-right tabular-nums">{totalText}</td></tr>
          </tfoot>
        </table>
      </div>
    </Card>
  );
}
