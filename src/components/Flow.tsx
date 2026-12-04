"use client";
import Link from "next/link";
import clsx from "clsx";
import { ChevronRight, Handshake, FileText, Calculator, FileSignature, Truck, ReceiptText, Undo2, Banknote, CircleCheckBig } from "lucide-react";

const STEPS = [
  { href: "/prospect", label: "Prospect", icon: Handshake },
  { href: "/penawaran", label: "Penawaran", icon: FileText },
  { href: "/cost-structure", label: "Cost Structure", icon: Calculator },
  { href: "/kontrak", label: "Kontrak", icon: FileSignature },
  { href: "/deployment", label: "Deploy Unit/Driver", icon: Truck },
  { href: "/invoice", label: "Invoice", icon: ReceiptText },
  { href: "/retur", label: "Retur", icon: Undo2 },
  { href: "/pembayaran", label: "Pembayaran", icon: Banknote },
  { href: "/clearing", label: "Clear AR", icon: CircleCheckBig },
];

export function Flow({ active }: { active?: string }) {
  return (
    <div data-anim className="mb-6 overflow-x-auto rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="flex min-w-max items-center gap-1">
        {STEPS.map((s, i) => (
          <div key={s.href} className="flex items-center gap-1">
            <Link href={s.href} className={clsx(
              "flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition",
              active === s.href ? "bg-brand-600 text-white shadow" : "text-slate-600 hover:bg-slate-100",
            )}>
              <span className={clsx("flex h-6 w-6 items-center justify-center rounded-full text-[10px]", active === s.href ? "bg-white/20" : "bg-slate-100")}>
                <s.icon className="h-3.5 w-3.5" />
              </span>
              {i + 1}. {s.label}
            </Link>
            {i < STEPS.length - 1 && <ChevronRight className="h-4 w-4 text-slate-300" />}
          </div>
        ))}
      </div>
    </div>
  );
}
