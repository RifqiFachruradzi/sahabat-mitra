# Sahabat Mitra — Account Receivable Management System (ARMS)

Aplikasi manajemen piutang untuk perusahaan sewa kendaraan: mulai dari **Prospect → Penawaran → Cost Structure → Kontrak → Deploy Unit & Driver → Other Cost → Invoice → Retur → Pembayaran → Pelunasan & Clear AR**, lengkap dengan **Aging AR**, **cadangan PSAK 71 (ECL)**, **Dashboard**, dan analisa **Segmen / Bisnis Area**.

## Teknologi

| Lapisan | Pilihan |
|---|---|
| Framework | Next.js 15 (App Router) + React 19 + TypeScript |
| Styling | Tailwind CSS v4 |
| Ikon | Lucide (icon set SVG, tanpa emoji) |
| Animasi | anime.js (transisi halaman, counter KPI, modal, tabel, progress bar) |
| Grafik | Recharts (palet tervalidasi aman buta warna) |
| State | Zustand + persist (localStorage) |

## Modul

- **Dashboard** — total piutang, overdue, DSO, penerimaan, ECL, utilisasi unit, pipeline, grafik penagihan vs penerimaan, umur piutang, top debitur.
- **Master Data Customer** — input, approve, **reject** & **block / unblock** dengan alasan & riwayat; termin **jatuh tempo** (NET hari) & credit limit.
- **Segmen / Bisnis Area**, **Unit**, **Driver** (masa berlaku SIM, penugasan).
- **Prospect** — pengajuan kebutuhan customer (Sewa Unit, Jasa Driver, Rental Harian), review **Confirm / Reject**, papan status hingga Won/Lost.
- **Cost Structure** per kebutuhan:
  - *Unit*: type, merk, model, tahun, harga perolehan (Off The Road / OTR + biaya surat), discount, PPnBM, PPN, umur, % nilai sisa, rate depresiasi (otomatis), rate interest, asuransi, service, opex & margin; harga sewa bulanan/harian.
  - *Driver*: UMP/UMK/UMR, BPJS, tunjangan kehadiran & pulsa, seragam, ID card, tool, overhead, interest TOP & margin.
- **Penawaran** (harga otomatis dari cost structure, cetak) → **Kontrak**.
- **Deploy Unit & Driver** ke kontrak, penarikan unit, log deployment.
- **Other Cost** — reimbursable (otomatis masuk invoice) atau internal.
- **Invoice** — generate bulanan dari kontrak aktif, invoice manual, posting (cek block & credit limit), batal.
- **Retur / Credit Note** — mengurangi piutang invoice.
- **Pembayaran** — alokasi FIFO otomatis / manual, unapplied cash, reverse.
- **Pelunasan & Clear AR** — clearing invoice lunas, write-off selisih kecil & piutang tak tertagih.
- **Aging AR** — 7 bucket, per tanggal posisi & segmen, drill-down, export CSV.
- **PSAK 71** — provision matrix (simplified approach), forward-looking adjustment, penilaian individual, usulan & posting jurnal CKPN.

## Menjalankan

```bash
npm install
npm run dev
```

Buka http://localhost:3000. Data awal berisi satu contoh alur lengkap (pengajuan PT Contoh Logistik Nusantara sampai invoice lunas & clear); dapat dimuat ulang atau dikosongkan di menu **Pengaturan**.

## Deploy ke Vercel

Import repository ini di https://vercel.com/new (framework Next.js terdeteksi otomatis, tanpa konfigurasi tambahan), atau via CLI:

```bash
npx vercel --prod
```

> Catatan: data disimpan di browser (localStorage) per pengguna. Untuk multi-user, hubungkan ke database (mis. Postgres/Supabase) melalui API route.
