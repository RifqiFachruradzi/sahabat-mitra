"use client";
import { useState, type ReactNode } from "react";
import clsx from "clsx";
import { Building2, CheckCircle2, Eye, EyeOff, Landmark, Store, type LucideIcon } from "lucide-react";
import { Input } from "@/components/ui";
import { useStore } from "@/lib/store";
import { useStaggerIn } from "@/lib/anim";

export type Audience = "customer" | "vendor";

export const AUDIENCE: Record<Audience, { label: string; icon: LucideIcon; points: string[] }> = {
  customer: {
    label: "Pelanggan",
    icon: Building2,
    points: ["Ajukan kebutuhan unit, driver & rental harian", "Terima dan setujui penawaran secara online", "Pantau kontrak, invoice & status pembayaran"],
  },
  vendor: {
    label: "Vendor",
    icon: Store,
    points: ["Daftar sebagai mitra penyedia unit, driver atau jasa", "Pantau status verifikasi perusahaan", "Lihat pekerjaan & biaya yang ditugaskan"],
  },
};

export function AuthLayout({ audience, children }: { audience: Audience | "admin"; children: ReactNode }) {
  const ref = useStaggerIn<HTMLDivElement>([audience]);
  const company = useStore((s) => s.settings.companyName).trim() || "AR Management";
  const points = audience === "admin" ? ["Kelola prospect, kontrak & invoice", "Monitoring aging AR & cadangan PSAK 71", "Verifikasi pelanggan & vendor"] : AUDIENCE[audience].points;
  return (
    <div ref={ref} className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-brand-950 p-12 text-white lg:flex lg:flex-col">
        <div data-anim className="relative flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-white/10 ring-1 ring-white/15">
            <Landmark className="h-[18px] w-[18px]" />
          </div>
          <div className="leading-tight">
            <div className="text-[15px] font-semibold">{company}</div>
            <div className="text-xs text-white/50">Sewa Kendaraan &middot; AR Management System</div>
          </div>
        </div>
        <div className="relative mt-auto max-w-md">
          <h2 data-anim className="text-[28px] font-semibold leading-tight tracking-tight">
            {audience === "admin" ? "Masuk ke sistem internal" : `Portal ${AUDIENCE[audience].label}`}
          </h2>
          <ul className="mt-6 space-y-3">
            {points.map((p) => (
              <li data-anim key={p} className="flex items-start gap-3 text-sm text-white/70">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-white/40" />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div data-anim className="relative mt-10 text-xs text-white/40">&copy; {new Date().getFullYear()} {company}</div>
      </aside>
      <main className="flex items-center justify-center bg-white p-5 sm:p-10">
        <div className="w-full max-w-md">
          <div data-anim className="mb-6 flex items-center gap-3 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-brand-700 text-white">
              <Landmark className="h-[18px] w-[18px]" />
            </div>
            <div className="text-[15px] font-semibold text-slate-900">{company}</div>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}

/** Pilihan peran: Pelanggan / Vendor */
export function AudienceSwitch({ value, onChange }: { value: Audience; onChange: (a: Audience) => void }) {
  return (
    <div data-anim className="grid grid-cols-2 gap-0.5 rounded-md bg-slate-100 p-0.5" role="tablist">
      {(Object.keys(AUDIENCE) as Audience[]).map((a) => {
        const Icon = AUDIENCE[a].icon;
        return (
          <button
            key={a}
            type="button"
            role="tab"
            aria-selected={value === a}
            onClick={() => onChange(a)}
            className={clsx(
              "flex items-center justify-center gap-2 rounded py-2 text-[13px] font-medium transition",
              value === a ? "bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]" : "text-slate-500 hover:text-slate-800",
            )}
          >
            <Icon className="h-4 w-4" />
            {AUDIENCE[a].label}
          </button>
        );
      })}
    </div>
  );
}

export function PasswordInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={show ? "text" : "password"} className="pr-10" />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
        className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:text-slate-600">
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}
