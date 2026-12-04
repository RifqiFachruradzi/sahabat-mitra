"use client";
import { useState } from "react";
import { Database, Eraser, RefreshCcw, Save, Settings } from "lucide-react";
import { Button, Card, Field, Input, NumberInput, PageHeader, toast, useConfirm } from "@/components/ui";
import { useStore } from "@/lib/store";
import { useStaggerIn } from "@/lib/anim";

export default function PengaturanPage() {
  const ref = useStaggerIn<HTMLDivElement>();
  const { settings, setSettings, resetDemo, clearAll } = useStore();
  const [s, setS] = useState(settings);
  const { ask, node } = useConfirm();
  return (
    <div ref={ref}>
      <PageHeader icon={Settings} title="Pengaturan" description="Konfigurasi perusahaan & pengelolaan data aplikasi" />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Profil Perusahaan">
          <div className="space-y-4">
            <Field label="Nama Perusahaan"><Input value={s.companyName} onChange={(e) => setS({ ...s, companyName: e.target.value })} /><p className="mt-1 text-xs text-slate-500">Ditampilkan di sidebar, judul tab browser, invoice dan surat penawaran.</p></Field>
            <Field label="Tarif PPN default (%)"><NumberInput value={s.taxPct} onChange={(v) => setS({ ...s, taxPct: v })} /></Field>
            <Button icon={Save} onClick={() => { setSettings(s); toast("Pengaturan disimpan"); }}>Simpan</Button>
          </div>
        </Card>
        <Card title="Data Aplikasi">
          <div className="space-y-4 text-sm text-slate-600">
            <p className="flex gap-2"><Database className="h-4 w-4 shrink-0 text-slate-400" />Data tersimpan di browser (localStorage). Untuk penggunaan multi-user, hubungkan ke database (mis. PostgreSQL / Supabase) melalui API route.</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" icon={RefreshCcw} onClick={async () => { if (await ask("Muat ulang data contoh?", "Seluruh data saat ini akan diganti dengan satu contoh alur lengkap: pengajuan sampai AR lunas.", { tone: "warning" })) { resetDemo(); toast("Data contoh dimuat"); } }}>Muat Data Contoh</Button>
              <Button variant="danger" icon={Eraser} onClick={async () => { if (await ask("Kosongkan semua data?", "Seluruh transaksi & master data akan dihapus (master segment tetap).", { tone: "danger" })) { clearAll(); toast("Data dikosongkan"); } }}>Kosongkan Data</Button>
            </div>
          </div>
        </Card>
      </div>
      {node}
    </div>
  );
}
