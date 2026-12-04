/** Palet grafik (urutan tetap). Seri utama abu-abu grafit, sesuai warna aksen aplikasi. */
export const SERIES = ["#52525b", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17"];
export const SEQ = "#52525b";
export const AXIS = { fill: "#64748b", fontSize: 11 };
export const GRID = "#f1f5f9";
export const csvDownload = (name: string, rows: (string | number)[][]) => {
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  a.download = name;
  a.click();
};

/** Gaya legend & tooltip netral */
export const LEGEND_PROPS = {
  iconType: "circle" as const,
  iconSize: 8,
  wrapperStyle: { fontSize: 12, paddingTop: 8 },
  formatter: (v: string) => <span style={{ color: "#475569" }}>{v}</span>,
};
export const TOOLTIP_STYLE = {
  contentStyle: { borderRadius: 6, border: "1px solid #e2e8f0", boxShadow: "0 4px 12px rgba(15,23,42,0.08)", fontSize: 12 },
  cursor: { fill: "#f8fafc" },
};
