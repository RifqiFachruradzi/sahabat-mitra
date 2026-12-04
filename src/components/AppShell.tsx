"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import clsx from "clsx";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Bell, Menu, PanelLeftClose, Landmark, CalendarDays, LogOut } from "lucide-react";
import { animate, stagger } from "animejs";
import { NAV, PORTAL_NAV, VENDOR_NAV } from "./nav";
import { Toaster } from "./ui";
import { useStore, useInvoiceViews } from "@/lib/store";
import { fmtDate, todayISO } from "@/lib/format";
import { ROLE_HOME, ROLE_LABEL, useAuth, useCurrentUser } from "@/lib/auth";
import type { UserRole } from "@/lib/types";

const PUBLIC = ["/login", "/register"];
const allowed = (role: UserRole, path: string) =>
  role === "customer" ? path.startsWith("/portal") : role === "vendor" ? path.startsWith("/mitra") : !path.startsWith("/portal") && !path.startsWith("/mitra");
const NAV_BY_ROLE = { admin: NAV, customer: PORTAL_NAV, vendor: VENDOR_NAV };
const SUBTITLE = { admin: "AR Management System", customer: "Portal Pelanggan", vendor: "Portal Vendor" };

export default function AppShell({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const companyName = useStore((s) => s.settings.companyName);
  const brand = companyName.trim() || "AR Management";

  useEffect(() => {
    if (ready) document.title = `${brand} - Account Receivable Management System`;
  }, [ready, brand, pathname]);

  const router = useRouter();
  const user = useCurrentUser();
  const logout = useAuth((s) => s.logout);
  const isPublic = PUBLIC.includes(pathname);
  const role: UserRole = user?.role ?? "admin";

  useEffect(() => {
    Promise.all([useStore.persist.rehydrate(), useAuth.persist.rehydrate()])
      .then(() => useAuth.getState().ensureAdmin())
      .then(() => setReady(true));
  }, []);

  // Guard: wajib login, dan tiap peran hanya boleh membuka menunya sendiri
  const redirect = !ready ? null : !user ? (isPublic ? null : "/login") : isPublic || !allowed(user.role, pathname) ? ROLE_HOME[user.role] : null;
  useEffect(() => {
    if (redirect) router.replace(redirect);
  }, [redirect, router]);

  useEffect(() => {
    if (!ready || !navRef.current) return;
    animate(navRef.current.querySelectorAll("[data-nav]"), {
      opacity: [0, 1],
      translateX: [-16, 0],
      delay: stagger(25),
      duration: 500,
      ease: "outExpo",
    });
  }, [ready, role, isPublic]);

  useEffect(() => setOpen(false), [pathname]);

  if (isPublic || !ready || redirect) {
    return (
      <div className="min-h-screen bg-slate-50">
        {ready && isPublic && !redirect ? children : <div className="flex min-h-screen items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-200 border-t-brand-600" /></div>}
        <Toaster />
      </div>
    );
  }

  const initials = (user?.name ?? "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside
        className={clsx(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-sidebar text-slate-300 transition-transform lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-16 items-center gap-3 border-b border-white/5 px-5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-400 to-brand-600 text-white shadow-lg shadow-brand-900/40">
            <Landmark className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate text-sm font-bold text-white" title={brand}>{ready ? brand : "\u00a0"}</div>
            <div className="text-[11px] text-slate-400">{SUBTITLE[role]}</div>
          </div>
          <button className="shrink-0 lg:hidden" onClick={() => setOpen(false)} aria-label="Tutup menu">
            <PanelLeftClose className="h-5 w-5" />
          </button>
        </div>
        <nav ref={navRef} className="flex-1 overflow-y-auto px-3 py-4 scrollbar-thin">
          {NAV_BY_ROLE[role].map((g) => (
            <div key={g.group} className="mb-4">
              <div data-nav className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                {g.group}
              </div>
              {g.items.map((it) => {
                const active = ["/", "/portal", "/mitra"].includes(it.href) ? pathname === it.href : pathname.startsWith(it.href);
                return (
                  <Link
                    key={it.href}
                    href={it.href}
                    data-nav
                    className={clsx(
                      "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors",
                      active ? "bg-brand-600/90 text-white shadow-md shadow-brand-950/40" : "hover:bg-white/5 hover:text-white",
                    )}
                  >
                    <it.icon className={clsx("h-4 w-4", active ? "text-white" : "text-slate-500 group-hover:text-slate-300")} />
                    {it.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="border-t border-white/5 p-4 text-[11px] text-slate-500">
          {role === "admin" ? <>PSAK 71 &middot; Simplified Approach</> : <>Login sebagai {ROLE_LABEL[role]}</>}
        </div>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden" onClick={() => setOpen(false)} />}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/80 px-4 backdrop-blur sm:px-6">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Buka menu">
            <Menu className="h-5 w-5 text-slate-600" />
          </button>
          <div className="hidden items-center gap-2 text-sm text-slate-500 sm:flex">
            <CalendarDays className="h-4 w-4" />
            Posisi per {fmtDate(todayISO())}
          </div>
          <div className="ml-auto flex items-center gap-3">
            {role === "admin" && <OverdueBell />}
            <div className="flex items-center gap-2.5 rounded-full border border-slate-200 py-1 pl-1 pr-1">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">{initials}</div>
              <div className="hidden max-w-[180px] text-xs leading-tight sm:block">
                <div className="truncate font-semibold text-slate-700">{user?.name}</div>
                <div className="truncate text-slate-400">{ROLE_LABEL[role]} &middot; {user?.email}</div>
              </div>
              <button
                onClick={() => { logout(); router.replace("/login"); }}
                title="Keluar"
                aria-label="Keluar"
                className="flex h-7 w-7 items-center justify-center rounded-full text-slate-500 hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1400px] flex-1 p-4 sm:p-6">
          <div key={pathname}>{children}</div>
        </main>
      </div>
      <Toaster />
    </div>
  );
}

function OverdueBell() {
  const views = useInvoiceViews();
  const n = views.filter((v) => v.displayStatus === "overdue").length;
  return (
    <Link href="/aging" className="relative rounded-full p-2 text-slate-500 hover:bg-slate-100" title={`${n} invoice jatuh tempo`}>
      <Bell className="h-5 w-5" />
      {n > 0 && (
        <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
          {n}
        </span>
      )}
    </Link>
  );
}
