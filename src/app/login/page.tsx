"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, FlaskConical, LogIn, ShieldCheck, TriangleAlert } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";
import { AUDIENCE, AudienceSwitch, AuthLayout, PasswordInput, type Audience } from "@/components/auth/AuthLayout";
import { DEFAULT_ADMIN, DEV_LOGIN, ROLE_HOME, normEmail, useAuth } from "@/lib/auth";
import { useStore } from "@/lib/store";
import { nextCode } from "@/lib/vendors";
import { todayISO, uid } from "@/lib/format";
import type { AppUser, Customer, UserRole, Vendor } from "@/lib/types";
import { useQueryParam } from "@/lib/useQueryParam";

export default function LoginPage() {
  const router = useRouter();
  const login = useAuth((s) => s.login);
  const { loginAs, createUser } = useAuth();
  const as = useQueryParam("as");
  const [mode, setMode] = useState<Audience | "admin">("customer");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (as === "vendor" || as === "customer" || as === "admin") setMode(as);
  }, [as]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (DEV_LOGIN) {
      setBusy(true);
      const res = await devLogin(mode);
      setBusy(false);
      if (typeof res === "string") return setError(res);
      return router.replace(ROLE_HOME[res.role]);
    }
    if (!email || !password) return setError("Email dan password wajib diisi");
    setBusy(true);
    const res = await login(email, password, [mode]);
    setBusy(false);
    if (typeof res === "string") return setError(res);
    router.replace(ROLE_HOME[res.role]);
  };

  /**
   * Mode pengembangan: masuk tanpa cek password.
   * Pakai akun dengan email yang diketik (jika ada), atau akun pertama untuk peran tsb.
   * Jika belum ada akun pelanggan/vendor, dibuat akun uji beserta data perusahaannya.
   */
  const devLogin = async (role: UserRole): Promise<AppUser | string> => {
    const { users } = useAuth.getState();
    const data = useStore.getState();
    const linked = (u: AppUser) =>
      u.role === "admin" || (u.role === "customer" ? data.customers.some((c) => c.id === u.customerId) : data.vendors.some((v) => v.id === u.vendorId));
    const typed = email.trim() ? users.find((u) => u.email === normEmail(email) && u.role === role && linked(u)) : undefined;
    let user = typed ?? users.find((u) => u.role === role && linked(u));
    if (!user) {
      const today = todayISO();
      const history = [{ date: today, action: "Dibuat", note: "Akun uji (mode pengembangan)" }];
      const base = { address: "", city: "", npwp: "", pic: "Pengguna Uji", phone: "", status: "active" as const, createdAt: today, history };
      let link: Partial<AppUser> = {};
      if (role === "customer") {
        let c: Customer | undefined = data.customers[0];
        if (!c) {
          c = { ...base, id: uid(), code: nextCode("CUS", data.customers), name: "PT Pelanggan Uji", email: "dev-pelanggan@arms.local", segmentId: data.segments[0]?.id ?? "", termDays: 30, creditLimit: 0 };
          data.upsert("customers", c);
        }
        link = { customerId: c.id };
      } else if (role === "vendor") {
        let v: Vendor | undefined = data.vendors[0];
        if (!v) {
          v = { ...base, id: uid(), code: nextCode("VEN", data.vendors), name: "PT Vendor Uji", email: "dev-vendor@arms.local", category: "other", bankAccount: "" };
          data.upsert("vendors", v);
        }
        link = { vendorId: v.id };
      }
      const devEmail = `dev-${role}-${uid().slice(0, 4)}@arms.local`;
      const res = await createUser({ role, name: "Pengguna Uji", email: devEmail, ...link }, uid());
      if (typeof res === "string") return res;
      user = res;
    }
    loginAs(user.id);
    return user;
  };

  const label = mode === "admin" ? "Staf Internal" : AUDIENCE[mode].label;

  return (
    <AuthLayout audience={mode}>
      <div data-anim className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Masuk</h1>
        <p className="mt-1 text-sm text-slate-500">
          {mode === "admin" ? "Login khusus staf internal perusahaan." : DEV_LOGIN ? "Pilih jenis akun Anda, lalu klik Masuk." : "Pilih jenis akun Anda, lalu masukkan email & password."}
        </p>
      </div>

      {mode === "admin" ? (
        <button data-anim type="button" onClick={() => setMode("customer")} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline">
          <ArrowLeft className="h-4 w-4" />Kembali ke login Pelanggan / Vendor
        </button>
      ) : (
        <AudienceSwitch value={mode} onChange={(a) => { setMode(a); setError(""); }} />
      )}

      {DEV_LOGIN && (
        <div data-anim className="mt-5 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-[13px] text-amber-800">
          <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" />
          <span><b>Mode pengembangan:</b> email &amp; password tidak dicek. Langsung klik tombol Masuk.</span>
        </div>
      )}
      <form onSubmit={submit} className="mt-5 space-y-4">
        <div data-anim><Field label={DEV_LOGIN ? "Email (opsional)" : "Email"}><Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@perusahaan.co.id" /></Field></div>
        <div data-anim><Field label={DEV_LOGIN ? "Password (opsional)" : "Password"}><PasswordInput autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field></div>
        {error && (
          <div className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700">
            <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" />{error}
          </div>
        )}
        <div data-anim><Button type="submit" icon={LogIn} disabled={busy} className="h-10 w-full">Masuk sebagai {label}</Button></div>
      </form>

      {mode !== "admin" ? (
        <div data-anim className="mt-6 space-y-3 text-center text-sm text-slate-500">
          <p>
            Belum punya akun {label.toLowerCase()}?{" "}
            <Link href={`/register?as=${mode}`} className="font-medium text-brand-700 hover:underline">Daftar sebagai {label}</Link>
          </p>
          <button type="button" onClick={() => { setMode("admin"); setError(""); }} className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-600">
            <ShieldCheck className="h-3.5 w-3.5" />Login staf internal
          </button>
        </div>
      ) : (
        !DEV_LOGIN && <div data-anim className="mt-6 rounded-lg border border-dashed border-slate-300 p-3 text-xs text-slate-500">
          Akun awal: <b>{DEFAULT_ADMIN.email}</b> / <b>{DEFAULT_ADMIN.password}</b>. Ganti password di menu Pengguna setelah login.
        </div>
      )}
    </AuthLayout>
  );
}
