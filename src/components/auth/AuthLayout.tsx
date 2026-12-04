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
      <aside className="relative hidden overflow-hidden bg-sidebar p-10 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-600/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-brand-500/20 blur-3xl" />
        <div data-anim className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 shadow-lg shadow-brand-900/40">
            <Landmark className="h-6 w-6" />
          </div>
          <div className="leading-tight">
            <div className="text-lg font-bold">{company}</div>
            <div className="text-xs text-slate-400">Sewa Kendaraan &middot; AR Management System</div>
          </div>
        </div>
        <div className="relative mt-auto max-w-md">
          <h2 data-anim className="text-3xl font-bold leading-tight">
            {audience === "admin" ? "Masuk ke sistem internal" : `Portal ${AUDIENCE[audience].label}`}
          </h2>
          <ul className="mt-6 space-y-3">
            {points.map((p) => (
              <li data-anim key={p} className="flex items-start gap-3 text-sm text-slate-300">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-400" />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div data-anim className="relative mt-10 text-xs text-slate-500">&copy; {new Date().getFullYear()} {company}</div>
      </aside>
      <main className="flex items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-md">
          <div data-anim className="mb-6 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 text-white">
              <Landmark className="h-5 w-5" />
            </div>
            <div className="text-base font-bold text-slate-900">{company}</div>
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
    <div data-anim className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1" role="tablist">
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
              "flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition",
              value === a ? "bg-white text-brand-700 shadow-sm" : "text-slate-500 hover:text-slate-700",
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
