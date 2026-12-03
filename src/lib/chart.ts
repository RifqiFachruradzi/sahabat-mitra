/** Palet grafik tervalidasi (CVD-safe, urutan tetap) */
export const SERIES = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17"];
export const SEQ = "#257de0";
export const AXIS = { stroke: "#94a3b8", fontSize: 11 };
export const GRID = "#eef2f7";
export const csvDownload = (name: string, rows: (string | number)[][]) => {
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  a.download = name;
  a.click();
};
