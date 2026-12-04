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
    <div data-anim className="mb-6 overflow-x-auto rounded-lg border border-slate-200 bg-white px-2 py-1.5">
      <div className="flex min-w-max items-center gap-1">
        {STEPS.map((s, i) => (
          <div key={s.href} className="flex items-center gap-1">
            <Link href={s.href} className={clsx(
              "flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium transition",
              active === s.href ? "bg-brand-50 text-brand-800" : "text-slate-500 hover:bg-slate-50 hover:text-slate-800",
            )}>
              <span className={clsx("flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold tabular-nums", active === s.href ? "bg-brand-700 text-white" : "bg-slate-100 text-slate-500")}>
                {i + 1}
              </span>
              {s.label}
            </Link>
            {i < STEPS.length - 1 && <ChevronRight className="h-3.5 w-3.5 text-slate-300" />}
          </div>
        ))}
      </div>
    </div>
  );
}
