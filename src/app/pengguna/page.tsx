"use client";
import { useState } from "react";
import { KeyRound, Plus, Trash2, UsersRound } from "lucide-react";
import { Badge, Button, DataTable, Field, IconButton, Input, Modal, PageHeader, Tabs, toast, useConfirm, type Tone } from "@/components/ui";
import { PasswordInput } from "@/components/auth/AuthLayout";
import { ROLE_LABEL, useAuth, useCurrentUser } from "@/lib/auth";
import { useLookup } from "@/lib/store";
import { useStaggerIn } from "@/lib/anim";
import type { AppUser, UserRole } from "@/lib/types";
import { fmtDate } from "@/lib/format";

const ROLE_TONE: Record<UserRole, Tone> = { admin: "brand", customer: "emerald", vendor: "violet" };

export default function PenggunaPage() {
  const ref = useStaggerIn<HTMLDivElement>();
  const { users, createUser, setPassword, removeUsers } = useAuth();
  const me = useCurrentUser();
  const lk = useLookup();
  const [tab, setTab] = useState<"all" | UserRole>("all");
  const [add, setAdd] = useState<{ name: string; email: string; password: string } | null>(null);
  const [pw, setPw] = useState<{ user: AppUser; password: string } | null>(null);
  const { ask, node } = useConfirm();
  const rows = tab === "all" ? users : users.filter((u) => u.role === tab);
  const count = (r: UserRole) => users.filter((u) => u.role === r).length;

  const linked = (u: AppUser) => {
    if (u.customerId) { const c = lk.customer.get(u.customerId); return c ? `${c.code} · ${c.name}` : "Data customer terhapus"; }
    if (u.vendorId) { const v = lk.vendor.get(u.vendorId); return v ? `${v.code} · ${v.name}` : "Data vendor terhapus"; }
    return "-";
  };

  const saveAdd = async () => {
    if (!add) return;
    if (!add.name.trim() || !add.email.trim()) return toast("Nama & email wajib diisi", "error");
    if (add.password.length < 8) return toast("Password minimal 8 karakter", "error");
    const res = await createUser({ role: "admin", name: add.name.trim(), email: add.email }, add.password);
    if (typeof res === "string") return toast(res, "error");
    toast("Staf internal ditambahkan");
    setAdd(null);
  };

  const savePw = async () => {
    if (!pw) return;
    if (pw.password.length < 8) return toast("Password minimal 8 karakter", "error");
    await setPassword(pw.user.id, pw.password);
    toast("Password diperbarui");
    setPw(null);
  };

  const del = async (u: AppUser) => {
    if (u.id === me?.id) return toast("Tidak dapat menghapus akun sendiri", "error");
    if (u.role === "admin" && count("admin") <= 1) return toast("Minimal harus ada satu staf internal", "error");
    if (await ask("Hapus akun?", <>Akun <b>{u.email}</b> akan dihapus. Data master customer/vendor tidak ikut terhapus.</>, { tone: "danger" })) {
      removeUsers((x) => x.id === u.id);
      toast("Akun dihapus");
    }
  };

  return (
    <div ref={ref}>
      <PageHeader icon={UsersRound} title="Pengguna" description="Akun login staf internal, pelanggan dan vendor"
        actions={<Button icon={Plus} onClick={() => setAdd({ name: "", email: "", password: "" })}>Staf Internal Baru</Button>} />
      <DataTable rows={rows} search={(u) => `${u.name} ${u.email}`}
        toolbar={<Tabs value={tab} onChange={setTab} tabs={[
          { value: "all", label: "Semua", count: users.length },
          { value: "admin", label: "Staf Internal", count: count("admin") },
          { value: "customer", label: "Pelanggan", count: count("customer") },
          { value: "vendor", label: "Vendor", count: count("vendor") },
        ]} />}
        columns={[
          { key: "n", header: "Nama", render: (u) => <div><div className="font-medium text-slate-800">{u.name}{u.id === me?.id && <span className="ml-1.5 text-xs text-slate-400">(Anda)</span>}</div><div className="text-xs text-slate-500">{u.email}</div></div> },
          { key: "r", header: "Peran", render: (u) => <Badge tone={ROLE_TONE[u.role]}>{ROLE_LABEL[u.role]}</Badge> },
          { key: "l", header: "Perusahaan Terkait", render: (u) => <span className="text-xs">{linked(u)}</span> },
          { key: "d", header: "Dibuat", render: (u) => fmtDate(u.createdAt) },
          { key: "a", header: "", align: "right", render: (u) => (
            <div className="flex justify-end">
              <IconButton icon={KeyRound} title="Atur password" onClick={() => setPw({ user: u, password: "" })} />
              <IconButton icon={Trash2} title="Hapus akun" tone="rose" onClick={() => del(u)} />
            </div>
          ) },
        ]} />

      <Modal open={!!add} onClose={() => setAdd(null)} size="sm" title="Staf Internal Baru"
        footer={<><Button variant="secondary" onClick={() => setAdd(null)}>Batal</Button><Button onClick={saveAdd}>Simpan</Button></>}>
        {add && (
          <div className="space-y-4">
            <Field label="Nama" required><Input value={add.name} onChange={(e) => setAdd({ ...add, name: e.target.value })} /></Field>
            <Field label="Email" required><Input type="email" value={add.email} onChange={(e) => setAdd({ ...add, email: e.target.value })} /></Field>
            <Field label="Password" required hint="Minimal 8 karakter"><PasswordInput autoComplete="new-password" value={add.password} onChange={(e) => setAdd({ ...add, password: e.target.value })} /></Field>
          </div>
        )}
      </Modal>

      <Modal open={!!pw} onClose={() => setPw(null)} size="sm" title={`Atur Password: ${pw?.user.email ?? ""}`}
        footer={<><Button variant="secondary" onClick={() => setPw(null)}>Batal</Button><Button onClick={savePw}>Simpan</Button></>}>
        {pw && <Field label="Password baru" hint="Minimal 8 karakter"><PasswordInput autoComplete="new-password" value={pw.password} onChange={(e) => setPw({ ...pw, password: e.target.value })} /></Field>}
      </Modal>
      {node}
    </div>
  );
}
