"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, LogIn, ShieldCheck, TriangleAlert } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";
import { AUDIENCE, AudienceSwitch, AuthLayout, PasswordInput, type Audience } from "@/components/auth/AuthLayout";
import { DEFAULT_ADMIN, ROLE_HOME, useAuth } from "@/lib/auth";
import { useQueryParam } from "@/lib/useQueryParam";

export default function LoginPage() {
  const router = useRouter();
  const login = useAuth((s) => s.login);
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
    if (!email || !password) return setError("Email dan password wajib diisi");
    setBusy(true);
    const res = await login(email, password, [mode]);
    setBusy(false);
    if (typeof res === "string") return setError(res);
    router.replace(ROLE_HOME[res.role]);
  };

  const label = mode === "admin" ? "Staf Internal" : AUDIENCE[mode].label;

  return (
    <AuthLayout audience={mode}>
      <div data-anim className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Masuk</h1>
        <p className="mt-1 text-sm text-slate-500">
          {mode === "admin" ? "Login khusus staf internal perusahaan." : "Pilih jenis akun Anda, lalu masukkan email & password."}
        </p>
      </div>

      {mode === "admin" ? (
        <button data-anim type="button" onClick={() => setMode("customer")} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline">
          <ArrowLeft className="h-4 w-4" />Kembali ke login Pelanggan / Vendor
        </button>
      ) : (
        <AudienceSwitch value={mode} onChange={(a) => { setMode(a); setError(""); }} />
      )}

      <form onSubmit={submit} className="mt-5 space-y-4">
        <div data-anim><Field label="Email"><Input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@perusahaan.co.id" /></Field></div>
        <div data-anim><Field label="Password"><PasswordInput autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} /></Field></div>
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
        <div data-anim className="mt-6 rounded-lg border border-dashed border-slate-300 p-3 text-xs text-slate-500">
          Akun awal: <b>{DEFAULT_ADMIN.email}</b> / <b>{DEFAULT_ADMIN.password}</b>. Ganti password di menu Pengguna setelah login.
        </div>
      )}
    </AuthLayout>
  );
}
