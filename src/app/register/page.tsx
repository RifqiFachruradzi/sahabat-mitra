"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { TriangleAlert, UserPlus } from "lucide-react";
import { Button, Field, Input, Select, Textarea, toast } from "@/components/ui";
import { AUDIENCE, AudienceSwitch, AuthLayout, PasswordInput, type Audience } from "@/components/auth/AuthLayout";
import { ROLE_HOME, normEmail, useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { useQueryParam } from "@/lib/useQueryParam";
import { VENDOR_CATEGORY_OPTIONS, nextCode } from "@/lib/vendors";
import { todayISO, uid } from "@/lib/format";
import { deleteFile, saveFile } from "@/lib/files";
import { FileField } from "@/components/FileField";
import type { Attachment, Customer, Vendor, VendorCategory } from "@/lib/types";

const empty = {
  company: "", npwp: "", city: "", address: "", pic: "", phone: "", email: "", password: "", confirm: "",
  category: "unit" as VendorCategory, bankAccount: "", agree: false,
  siupNo: "", aktaNo: "", aktaDate: "", aktaAddress: "", sameAddress: false,
};
type DocKey = "siup" | "npwp" | "akta";
const DOC_LABEL: Record<DocKey, string> = { siup: "SIUP / NIB", npwp: "NPWP", akta: "Akta Pendirian" };

export default function RegisterPage() {
  const router = useRouter();
  const as = useQueryParam("as");
  const register = useAuth((s) => s.register);
  const users = useAuth((s) => s.users);
  const { customers, vendors, segments, upsert, remove } = useStore();
  const [aud, setAud] = useState<Audience>("customer");
  const [f, setF] = useState(empty);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [docs, setDocs] = useState<Record<DocKey, File | null>>({ siup: null, npwp: null, akta: null });
  const [tried, setTried] = useState(false);

  useEffect(() => {
    if (as === "vendor" || as === "customer") setAud(as);
  }, [as]);

  const set = <K extends keyof typeof empty>(k: K, v: (typeof empty)[K]) => setF((s) => ({ ...s, [k]: v }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setTried(true);
    if (!f.company.trim() || !f.pic.trim() || !f.phone.trim() || !f.email.trim()) return setError("Lengkapi semua kolom bertanda *");
    if (aud === "customer") {
      const domicile = f.sameAddress ? f.aktaAddress : f.address;
      if (!f.siupNo.trim() || !f.npwp.trim() || !f.aktaNo.trim() || !f.aktaAddress.trim() || !domicile.trim()) return setError("Lengkapi data legalitas: No. SIUP, No. NPWP, Akta Pendirian dan kedua alamat");
      const missing = (Object.keys(docs) as DocKey[]).filter((k) => !docs[k]);
      if (missing.length) return setError(`Lampirkan dokumen: ${missing.map((k) => DOC_LABEL[k]).join(", ")}`);
    }
    if (!/^\S+@\S+\.\S+$/.test(f.email.trim())) return setError("Format email tidak valid");
    if (f.password.length < 8) return setError("Password minimal 8 karakter");
    if (f.password !== f.confirm) return setError("Konfirmasi password tidak sama");
    if (!f.agree) return setError("Centang persetujuan untuk melanjutkan");
    if (users.some((u) => u.email === normEmail(f.email))) return setError("Email sudah terdaftar. Silakan login.");

    setBusy(true);
    const today = todayISO();
    let files: Partial<Record<DocKey, Attachment>> = {};
    if (aud === "customer") {
      try {
        const keys = Object.keys(docs) as DocKey[];
        const saved = await Promise.all(keys.map((k) => saveFile(docs[k] as File)));
        files = Object.fromEntries(keys.map((k, i) => [k, saved[i]]));
      } catch {
        setBusy(false);
        return setError("Gagal menyimpan lampiran di browser. Coba lagi atau gunakan file yang lebih kecil.");
      }
    }
    const history = [{ date: today, action: "Registrasi online", note: `Registrasi melalui portal ${AUDIENCE[aud].label.toLowerCase()}` }];
    const base = {
      id: uid(), name: f.company.trim(), npwp: f.npwp.trim(), address: f.address.trim(), city: f.city.trim(), pic: f.pic.trim(),
      phone: f.phone.trim(), email: normEmail(f.email), status: "pending" as const, createdAt: today, history,
    };
    let entity: { key: "customers" | "vendors"; id: string };
    if (aud === "customer") {
      const c: Customer = {
        ...base, code: nextCode("CUS", customers), segmentId: segments[0]?.id ?? "", termDays: 30, creditLimit: 0,
        address: (f.sameAddress ? f.aktaAddress : f.address).trim(), aktaAddress: f.aktaAddress.trim(),
        siupNo: f.siupNo.trim(), siupFile: files.siup, npwpFile: files.npwp,
        aktaNo: f.aktaNo.trim(), aktaDate: f.aktaDate || undefined, aktaFile: files.akta,
      };
      upsert("customers", c);
      entity = { key: "customers", id: c.id };
    } else {
      const v: Vendor = { ...base, code: nextCode("VEN", vendors), category: f.category, bankAccount: f.bankAccount.trim() };
      upsert("vendors", v);
      entity = { key: "vendors", id: v.id };
    }
    const res = await register(
      { role: aud, name: f.pic.trim(), email: f.email, ...(aud === "customer" ? { customerId: entity.id } : { vendorId: entity.id }) },
      f.password,
    );
    setBusy(false);
    if (typeof res === "string") {
      remove(entity.key, entity.id);
      Object.values(files).forEach((a) => a && deleteFile(a.id));
      return setError(res);
    }
    toast("Registrasi berhasil. Akun menunggu verifikasi perusahaan.");
    router.replace(ROLE_HOME[res.role]);
  };

  const label = AUDIENCE[aud].label;

  return (
    <AuthLayout audience={aud}>
      <div data-anim className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Daftar Akun</h1>
        <p className="mt-1 text-sm text-slate-500">Data perusahaan akan diverifikasi oleh tim kami sebelum akun aktif penuh.</p>
      </div>
      <AudienceSwitch value={aud} onChange={(a) => { setAud(a); setError(""); }} />
      <form onSubmit={submit} className="mt-5 space-y-4">
        <div data-anim className="grid grid-cols-2 gap-3">
          <Field label={aud === "customer" ? "Nama Perusahaan" : "Nama Perusahaan Vendor"} required className="col-span-2">
            <Input value={f.company} onChange={(e) => set("company", e.target.value)} placeholder="PT ..." />
          </Field>
          {aud === "vendor" && (
            <Field label="Kategori Vendor" required className="col-span-2">
              <Select value={f.category} options={VENDOR_CATEGORY_OPTIONS} onChange={(e) => set("category", e.target.value as VendorCategory)} />
            </Field>
          )}
          {aud === "vendor" ? (
            <>
              <Field label="NPWP"><Input value={f.npwp} onChange={(e) => set("npwp", e.target.value)} placeholder="00.000.000.0-000.000" /></Field>
              <Field label="Kota"><Input value={f.city} onChange={(e) => set("city", e.target.value)} /></Field>
              <Field label="Alamat" className="col-span-2"><Textarea rows={2} value={f.address} onChange={(e) => set("address", e.target.value)} /></Field>
              <Field label="Rekening Bank" className="col-span-2"><Input value={f.bankAccount} onChange={(e) => set("bankAccount", e.target.value)} placeholder="Bank, no. rekening, atas nama" /></Field>
            </>
          ) : (
            <Field label="Kota" className="col-span-2"><Input value={f.city} onChange={(e) => set("city", e.target.value)} /></Field>
          )}
        </div>
        {aud === "customer" && (
          <div data-anim className="space-y-3 border-t border-slate-200 pt-4">
            <div>
              <div className="text-[13px] font-semibold text-slate-900">Legalitas Perusahaan</div>
              <div className="text-xs text-slate-500">Lampirkan hasil scan dokumen asli (PDF/JPG/PNG, maks. 2 MB per file).</div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="No. SIUP / NIB" required><Input value={f.siupNo} onChange={(e) => set("siupNo", e.target.value)} /></Field>
              <Field label="Lampiran SIUP / NIB" required><FileField file={docs.siup} invalid={tried && !docs.siup} onChange={(x) => setDocs((d) => ({ ...d, siup: x }))} /></Field>
              <Field label="No. NPWP" required><Input value={f.npwp} onChange={(e) => set("npwp", e.target.value)} placeholder="00.000.000.0-000.000" /></Field>
              <Field label="Lampiran NPWP" required><FileField file={docs.npwp} invalid={tried && !docs.npwp} onChange={(x) => setDocs((d) => ({ ...d, npwp: x }))} /></Field>
              <Field label="No. Akta Pendirian" required><Input value={f.aktaNo} onChange={(e) => set("aktaNo", e.target.value)} /></Field>
              <Field label="Tanggal Akta"><Input type="date" value={f.aktaDate} onChange={(e) => set("aktaDate", e.target.value)} /></Field>
              <Field label="Lampiran Akta Pendirian" required className="col-span-2"><FileField file={docs.akta} invalid={tried && !docs.akta} onChange={(x) => setDocs((d) => ({ ...d, akta: x }))} /></Field>
              <Field label="Alamat Sesuai Akta" required className="col-span-2"><Textarea rows={2} value={f.aktaAddress} onChange={(e) => set("aktaAddress", e.target.value)} /></Field>
              <div className="col-span-2">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-700">Alamat Domisili<span className="text-red-600"> *</span></span>
                  <label className="flex items-center gap-1.5 text-xs text-slate-600">
                    <input type="checkbox" className="h-3.5 w-3.5 accent-brand-600" checked={f.sameAddress} onChange={(e) => set("sameAddress", e.target.checked)} />
                    Sama dengan alamat akta
                  </label>
                </div>
                <Textarea rows={2} value={f.sameAddress ? f.aktaAddress : f.address} disabled={f.sameAddress} onChange={(e) => set("address", e.target.value)} placeholder="Alamat kantor operasional saat ini" />
              </div>
            </div>
          </div>
        )}
        <div data-anim className="grid grid-cols-2 gap-3 border-t border-slate-200 pt-4">
          <Field label="Nama PIC" required><Input value={f.pic} onChange={(e) => set("pic", e.target.value)} /></Field>
          <Field label="No. HP" required><Input value={f.phone} inputMode="tel" onChange={(e) => set("phone", e.target.value)} /></Field>
          <Field label="Email (untuk login)" required className="col-span-2"><Input type="email" autoComplete="email" value={f.email} onChange={(e) => set("email", e.target.value)} /></Field>
          <Field label="Password" required hint="Minimal 8 karakter"><PasswordInput autoComplete="new-password" value={f.password} onChange={(e) => set("password", e.target.value)} /></Field>
          <Field label="Konfirmasi Password" required><PasswordInput autoComplete="new-password" value={f.confirm} onChange={(e) => set("confirm", e.target.value)} /></Field>
        </div>
        <label data-anim className="flex items-start gap-2 text-sm text-slate-600">
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-brand-600" checked={f.agree} onChange={(e) => set("agree", e.target.checked)} />
          Saya menyatakan data yang diisi benar dan bersedia diverifikasi.
        </label>
        {error && (
          <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />{error}
          </div>
        )}
        <div data-anim><Button type="submit" icon={UserPlus} disabled={busy} className="h-10 w-full">Daftar sebagai {label}</Button></div>
      </form>
      <p data-anim className="mt-6 text-center text-sm text-slate-500">
        Sudah punya akun? <Link href={`/login?as=${aud}`} className="font-medium text-brand-700 hover:underline">Masuk</Link>
      </p>
    </AuthLayout>
  );
}
