import { Ban, CircleCheckBig, Clock, XCircle } from "lucide-react";
import clsx from "clsx";
import type { CustomerStatus } from "@/lib/types";

const INFO: Record<CustomerStatus, { title: string; text: string; cls: string; icon: typeof Clock }> = {
  pending: { title: "Menunggu verifikasi", text: "Data perusahaan Anda sedang diverifikasi oleh tim kami. Beberapa fitur aktif setelah akun disetujui.", cls: "border-amber-200 bg-amber-50 text-amber-800", icon: Clock },
  active: { title: "Akun terverifikasi", text: "Akun Anda aktif dan dapat menggunakan seluruh fitur portal.", cls: "border-emerald-200 bg-emerald-50 text-emerald-800", icon: CircleCheckBig },
  rejected: { title: "Registrasi ditolak", text: "Registrasi belum dapat disetujui. Hubungi tim kami untuk informasi lebih lanjut.", cls: "border-rose-200 bg-rose-50 text-rose-800", icon: XCircle },
  blocked: { title: "Akun diblokir", text: "Akun sementara diblokir. Hubungi tim kami untuk informasi lebih lanjut.", cls: "border-slate-300 bg-slate-100 text-slate-700", icon: Ban },
};

export function AccountStatus({ status, reason }: { status: CustomerStatus; reason?: string }) {
  const i = INFO[status];
  return (
    <div data-anim className={clsx("mb-5 flex items-start gap-3 rounded-xl border p-4", i.cls)}>
      <i.icon className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="text-sm">
        <div className="font-semibold">{i.title}</div>
        <div className="opacity-90">{i.text}</div>
        {reason && status !== "active" && <div className="mt-1 text-xs opacity-80">Keterangan: {reason}</div>}
      </div>
    </div>
  );
}

export function MissingEntity({ what }: { what: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
      Data {what} untuk akun ini tidak ditemukan (mungkin sudah dihapus oleh admin). Hubungi tim kami.
    </div>
  );
}
