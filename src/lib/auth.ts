"use client";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { AppUser, UserRole } from "./types";
import { todayISO, uid } from "./format";

/**
 * Autentikasi sisi browser (demo). Akun & sesi disimpan di localStorage dan password di-hash SHA-256.
 * Ini BUKAN pengamanan sungguhan: untuk produksi gunakan backend auth (mis. Supabase Auth / NextAuth + database).
 */

export const DEFAULT_ADMIN = { email: "admin@arms.local", password: "admin123" };
export const DEMO_ACCOUNTS = {
  customer: { email: "pelanggan@contoh.co.id", password: "pelanggan123" },
  vendor: { email: "vendor@contoh.co.id", password: "vendor123" },
};

/**
 * Mode pengembangan: email & password TIDAK dicek saat login.
 * Default aktif. Matikan dengan environment variable NEXT_PUBLIC_DEV_LOGIN=false (mis. di Vercel), lalu redeploy.
 */
export const DEV_LOGIN = process.env.NEXT_PUBLIC_DEV_LOGIN !== "false";

export const ROLE_LABEL: Record<UserRole, string> = { admin: "Staf Internal", customer: "Pelanggan", vendor: "Vendor" };
export const ROLE_HOME: Record<UserRole, string> = { admin: "/", customer: "/portal", vendor: "/mitra" };

export const normEmail = (e: string) => e.trim().toLowerCase();

export async function hashPassword(email: string, password: string) {
  const data = new TextEncoder().encode(`arms:${normEmail(email)}:${password}`);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

interface AuthStore {
  users: AppUser[];
  sessionId: string | null;
  login: (email: string, password: string, roles: UserRole[]) => Promise<AppUser | string>;
  /** Login tanpa cek password (mode pengembangan) */
  loginAs: (id: string) => void;
  register: (u: Omit<AppUser, "id" | "passwordHash" | "createdAt">, password: string) => Promise<AppUser | string>;
  createUser: (u: Omit<AppUser, "id" | "passwordHash" | "createdAt">, password: string) => Promise<AppUser | string>;
  setPassword: (id: string, password: string) => Promise<void>;
  logout: () => void;
  ensureAdmin: () => Promise<void>;
  addDemoUsers: (customerId: string, vendorId: string) => Promise<void>;
  removeUsers: (pred: (u: AppUser) => boolean) => void;
  updateUser: (id: string, p: Partial<AppUser>) => void;
}

export const useAuth = create<AuthStore>()(
  persist(
    (set, get) => ({
      users: [],
      sessionId: null,
      login: async (email, password, roles) => {
        const u = get().users.find((x) => x.email === normEmail(email));
        if (!u || u.passwordHash !== (await hashPassword(email, password))) return "Email atau password salah";
        if (!roles.includes(u.role)) return `Akun ini terdaftar sebagai ${ROLE_LABEL[u.role]}. Silakan login di tab ${ROLE_LABEL[u.role]}.`;
        set({ sessionId: u.id });
        return u;
      },
      loginAs: (id) => set({ sessionId: id }),
      register: async (data, password) => {
        const email = normEmail(data.email);
        if (get().users.some((x) => x.email === email)) return "Email sudah terdaftar";
        const u: AppUser = { ...data, email, id: uid(), passwordHash: await hashPassword(email, password), createdAt: todayISO() };
        set((s) => ({ users: [...s.users, u], sessionId: u.id }));
        return u;
      },
      createUser: async (data, password) => {
        const email = normEmail(data.email);
        if (get().users.some((x) => x.email === email)) return "Email sudah terdaftar";
        const u: AppUser = { ...data, email, id: uid(), passwordHash: await hashPassword(email, password), createdAt: todayISO() };
        set((s) => ({ users: [...s.users, u] }));
        return u;
      },
      setPassword: async (id, password) => {
        const u = get().users.find((x) => x.id === id);
        if (!u) return;
        const passwordHash = await hashPassword(u.email, password);
        set((s) => ({ users: s.users.map((x) => (x.id === id ? { ...x, passwordHash } : x)) }));
      },
      logout: () => set({ sessionId: null }),
      ensureAdmin: async () => {
        if (get().users.some((u) => u.role === "admin")) return;
        const admin: AppUser = {
          id: "usr-admin", role: "admin", name: "Finance AR", email: DEFAULT_ADMIN.email,
          passwordHash: await hashPassword(DEFAULT_ADMIN.email, DEFAULT_ADMIN.password), createdAt: todayISO(),
        };
        set((s) => ({ users: [admin, ...s.users] }));
      },
      addDemoUsers: async (customerId, vendorId) => {
        const mk = async (role: "customer" | "vendor", name: string): Promise<AppUser> => {
          const acc = DEMO_ACCOUNTS[role];
          return {
            id: `usr-demo-${role}`, role, name, email: acc.email, passwordHash: await hashPassword(acc.email, acc.password), createdAt: todayISO(),
            ...(role === "customer" ? { customerId } : { vendorId }),
          };
        };
        const demo = [await mk("customer", "Budi Santoso"), await mk("vendor", "Rudi Hartanto")];
        set((s) => ({ users: [...s.users.filter((u) => !demo.some((d) => d.email === u.email)), ...demo] }));
      },
      removeUsers: (pred) => set((s) => ({ users: s.users.filter((u) => !pred(u)), sessionId: s.users.some((u) => u.id === s.sessionId && pred(u)) ? null : s.sessionId })),
      updateUser: (id, p) => set((s) => ({ users: s.users.map((u) => (u.id === id ? { ...u, ...p } : u)) })),
    }),
    { name: "arms-auth-v1", storage: createJSONStorage(() => localStorage), skipHydration: true, version: 1 },
  ),
);

export function useCurrentUser() {
  return useAuth((s) => s.users.find((u) => u.id === s.sessionId) ?? null);
}
