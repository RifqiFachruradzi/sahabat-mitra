"use client";
import clsx from "clsx";
import { createPortal } from "react-dom";
import {
  ChevronLeft,
  ChevronRight,
  Inbox,
  Search,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { animateCount, animateIn } from "@/lib/anim";

/* ---------- Button ---------- */
type Variant = "primary" | "secondary" | "ghost" | "danger" | "success" | "warning";
export function Button({
  variant = "primary",
  size = "md",
  icon: Icon,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: "sm" | "md";
  icon?: LucideIcon;
}) {
  return (
    <button
      className={clsx(
        "inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/30",
        size === "sm" ? "h-8 px-2.5 text-xs" : "h-9 px-3.5 text-[13px]",
        {
          primary: "bg-brand-700 text-white hover:bg-brand-800",
          secondary: "bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 hover:text-slate-900",
          ghost: "text-slate-600 hover:bg-slate-100",
          danger: "bg-red-600 text-white hover:bg-red-700",
          success: "bg-emerald-700 text-white hover:bg-emerald-800",
          warning: "bg-amber-600 text-white hover:bg-amber-700",
        }[variant],
        className,
      )}
      {...rest}
    >
      {Icon && <Icon className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />}
      {children}
    </button>
  );
}

export function IconButton({
  icon: Icon,
  title,
  tone = "slate",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: LucideIcon;
  title: string;
  tone?: "slate" | "rose" | "emerald" | "amber" | "brand";
}) {
  return (
    <button
      title={title}
      aria-label={title}
      className={clsx(
        "inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors disabled:opacity-40 disabled:pointer-events-none",
        {
          slate: "text-slate-400 hover:bg-slate-100 hover:text-slate-700",
          rose: "text-slate-400 hover:bg-red-50 hover:text-red-600",
          emerald: "text-emerald-700 hover:bg-emerald-50",
          amber: "text-amber-700 hover:bg-amber-50",
          brand: "text-brand-700 hover:bg-brand-50",
        }[tone],
      )}
      {...rest}
    >
      <Icon className="h-4 w-4" />
    </button>
  );
}

/* ---------- Card ---------- */
export function Card({
  title,
  subtitle,
  actions,
  children,
  className,
  bodyClass,
}: {
  title?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClass?: string;
}) {
  return (
    <section data-anim className={clsx("rounded-lg border border-slate-200 bg-white", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3">
          <div>
            {title && <h3 className="text-[13px] font-semibold text-slate-900">{title}</h3>}
            {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={clsx(bodyClass ?? "p-5")}>{children}</div>
    </section>
  );
}

/* ---------- Page Header ---------- */
export function PageHeader({
  icon: Icon,
  title,
  description,
  actions,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div data-anim className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 items-center gap-3.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500">
          <Icon className="h-[18px] w-[18px]" />
        </div>
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">{title}</h1>
          {description && <p className="mt-0.5 text-[13px] text-slate-500">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/* ---------- Stat ---------- */
export function Stat({
  icon: Icon,
  label,
  value,
  format,
  hint,
  tone = "brand",
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  format: (v: number) => string;
  hint?: ReactNode;
  /** Bila diisi, kartu dapat diklik */
  onClick?: () => void;
  tone?: "brand" | "emerald" | "amber" | "rose" | "sky" | "violet";
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    animateCount(ref.current, value, format);
  }, [value, format]);
  // Netral: hanya status negatif (rose) yang diberi warna pada nilai
  return (
    <div data-anim
      className={clsx("rounded-lg border border-slate-200 bg-white px-5 py-4", onClick && "cursor-pointer transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-brand-500")}
      {...(onClick ? { role: "button", tabIndex: 0, onClick, onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } } } : {})}>
      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-[13px] font-medium text-slate-500">{label}</p>
        {onClick ? <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" /> : <Icon className="h-4 w-4 shrink-0 text-slate-300" />}
      </div>
      <div ref={ref} className={clsx("mt-2 truncate text-2xl font-semibold tracking-tight tabular-nums", tone === "rose" && value > 0 ? "text-red-700" : "text-slate-900")}>
        {format(value)}
      </div>
      {hint && <div className="mt-1 truncate text-xs text-slate-500">{hint}</div>}
    </div>
  );
}

/* ---------- Badge ---------- */
export type Tone = "slate" | "brand" | "emerald" | "amber" | "rose" | "sky" | "violet";
export function Badge({ tone = "slate", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset whitespace-nowrap",
        {
          slate: "bg-white text-slate-600 ring-slate-200",
          brand: "bg-white text-brand-700 ring-brand-200",
          emerald: "bg-white text-emerald-700 ring-emerald-200",
          amber: "bg-white text-amber-700 ring-amber-200",
          rose: "bg-white text-red-700 ring-red-200",
          sky: "bg-slate-50 text-slate-700 ring-slate-300",
          violet: "bg-white text-violet-700 ring-violet-200",
        }[tone],
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

/* ---------- Modal ---------- */
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl" | "full";
}) {
  const panel = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    animateIn(backdrop.current);
    animateIn(panel.current, "scale");
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 sm:p-8">
      <div ref={backdrop} className="fixed inset-0 bg-slate-900/40" onClick={onClose} />
      <div
        ref={panel}
        className={clsx(
          "relative w-full rounded-lg border border-slate-200 bg-white shadow-xl",
          { sm: "max-w-md", md: "max-w-2xl", lg: "max-w-4xl", xl: "max-w-6xl", full: "max-w-[min(96vw,1600px)]" }[size],
        )}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-[15px] font-semibold text-slate-900">{title}</h2>
          <IconButton icon={X} title="Tutup" onClick={onClose} />
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-6 py-5">{children}</div>
        {footer && (
          <div className="flex justify-end gap-2 rounded-b-xl border-t border-slate-100 px-6 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

/* ---------- Confirm ---------- */
export function useConfirm() {
  const [state, setState] = useState<{
    title: string;
    message: ReactNode;
    tone: Variant;
    withReason?: boolean;
    resolve: (v: string | false) => void;
  } | null>(null);
  const [reason, setReason] = useState("");
  const ask = (title: string, message: ReactNode, opts?: { tone?: Variant; withReason?: boolean }) =>
    new Promise<string | false>((resolve) => {
      setReason("");
      setState({ title, message, tone: opts?.tone ?? "primary", withReason: opts?.withReason, resolve });
    });
  const close = (v: string | false) => {
    state?.resolve(v);
    setState(null);
  };
  const node = (
    <Modal
      open={!!state}
      onClose={() => close(false)}
      title={state?.title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={() => close(false)}>
            Batal
          </Button>
          <Button
            variant={state?.tone}
            disabled={state?.withReason && !reason.trim()}
            onClick={() => close(reason || "ok")}
          >
            Konfirmasi
          </Button>
        </>
      }
    >
      <div className="space-y-3 text-sm text-slate-600">
        <div>{state?.message}</div>
        {state?.withReason && (
          <Field label="Alasan" required>
            <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} autoFocus />
          </Field>
        )}
      </div>
    </Modal>
  );
  return { ask, node };
}

/* ---------- Toast ---------- */
type ToastT = { id: number; msg: string; tone: "success" | "error" | "info" };
let pushToast: (msg: string, tone?: ToastT["tone"]) => void = () => {};
export const toast = (msg: string, tone: ToastT["tone"] = "success") => pushToast(msg, tone);
export function Toaster() {
  const [items, setItems] = useState<ToastT[]>([]);
  useEffect(() => {
    pushToast = (msg, tone = "success") => {
      const id = Date.now() + Math.random();
      setItems((s) => [...s, { id, msg, tone }]);
      setTimeout(() => setItems((s) => s.filter((t) => t.id !== id)), 3200);
    };
  }, []);
  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2">
      {items.map((t) => (
        <ToastItem key={t.id} t={t} />
      ))}
    </div>
  );
}
function ToastItem({ t }: { t: ToastT }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => animateIn(ref.current, "right"), []);
  return (
    <div
      ref={ref}
      className={clsx(
        "min-w-64 rounded-md border-l-4 bg-slate-900 px-4 py-3 text-[13px] font-medium text-white shadow-lg",
        { success: "border-emerald-400", error: "border-red-400", info: "border-slate-500" }[t.tone],
      )}
    >
      {t.msg}
    </div>
  );
}

/* ---------- Form ---------- */
export function Field({
  label,
  required,
  hint,
  children,
  className,
}: {
  label: string;
  required?: boolean;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={clsx("block", className)}>
      <span className="mb-1.5 block text-xs font-medium text-slate-700">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-slate-500">{hint}</span>}
    </label>
  );
}
const inputCls =
  "w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-[13px] text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15 disabled:bg-slate-50 disabled:text-slate-500";
export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={clsx(inputCls, props.className)} />;
}
export function NumberInput({
  value,
  onChange,
  ...rest
}: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> & {
  value: number;
  onChange: (v: number) => void;
}) {
  const [text, setText] = useState<string | null>(null);
  const shown = text ?? (Number.isFinite(value) ? value.toLocaleString("id-ID", { maximumFractionDigits: 4 }) : "");
  return (
    <input
      {...rest}
      inputMode="decimal"
      value={shown}
      onFocus={(e) => {
        setText(shown);
        rest.onFocus?.(e);
      }}
      onBlur={(e) => {
        setText(null);
        rest.onBlur?.(e);
      }}
      onChange={(e) => {
        const t = e.target.value.replace(/[^\d.,-]/g, "");
        setText(t);
        const n = Number(t.replace(/\./g, "").replace(",", "."));
        onChange(Number.isFinite(n) ? n : 0);
      }}
      className={clsx(inputCls, "text-right tabular-nums", rest.className)}
    />
  );
}
type Opt = { value: string; label: string };
export function Select({
  options = [],
  groups,
  placeholder,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
  options?: Opt[];
  /** Pilihan berkelompok; kelompok dengan satu pilihan bernama sama ditampilkan tanpa judul kelompok */
  groups?: { label: string; options: Opt[] }[];
  placeholder?: string;
}) {
  const opt = (o: Opt) => <option key={o.value} value={o.value}>{o.label}</option>;
  return (
    <select {...props} className={clsx(inputCls, "pr-8", props.className)}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map(opt)}
      {groups?.map((g) =>
        g.options.length === 1 && g.options[0].label.toLowerCase() === g.label.toLowerCase()
          ? opt(g.options[0])
          : <optgroup key={g.label} label={g.label}>{g.options.map(opt)}</optgroup>,
      )}
    </select>
  );
}
export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={clsx(inputCls, props.className)} />;
}

/* ---------- Tabs ---------- */
export function Tabs<T extends string>({
  value,
  onChange,
  tabs,
}: {
  value: T;
  onChange: (v: T) => void;
  tabs: { value: T; label: string; count?: number }[];
}) {
  return (
    <div className="inline-flex flex-wrap gap-0.5 rounded-md bg-slate-100 p-0.5">
      {tabs.map((t) => (
        <button
          key={t.value}
          onClick={() => onChange(t.value)}
          className={clsx(
            "rounded px-3 py-1.5 text-xs font-medium transition",
            value === t.value ? "bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]" : "text-slate-500 hover:text-slate-800",
          )}
        >
          {t.label}
          {t.count !== undefined && (
            <span className={clsx("ml-1.5 tabular-nums text-[11px]", value === t.value ? "text-slate-500" : "text-slate-400")}>
              {t.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

/* ---------- DataTable ---------- */
export interface Column<T> {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  align?: "left" | "right" | "center";
  className?: string;
  footer?: ReactNode;
}
export function DataTable<T extends { id: string }>({
  rows,
  columns,
  search,
  pageSize = 10,
  toolbar,
  empty = "Belum ada data",
  onRowClick,
  showFooter,
}: {
  rows: T[];
  columns: Column<T>[];
  search?: (row: T) => string;
  pageSize?: number;
  toolbar?: ReactNode;
  empty?: string;
  onRowClick?: (row: T) => void;
  showFooter?: boolean;
}) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const filtered = useMemo(() => {
    if (!q || !search) return rows;
    const s = q.toLowerCase();
    return rows.filter((r) => search(r).toLowerCase().includes(s));
  }, [rows, q, search]);
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const cur = Math.min(page, pages - 1);
  const slice = filtered.slice(cur * pageSize, cur * pageSize + pageSize);
  const tbody = useRef<HTMLTableSectionElement>(null);
  useEffect(() => {
    if (!tbody.current) return;
    tbody.current.querySelectorAll("tr").forEach((tr, i) => {
      (tr as HTMLElement).style.opacity = "0";
      setTimeout(() => animateIn(tr), i * 22);
    });
  }, [cur, q, rows.length]);
  return (
    <div data-anim className="rounded-lg border border-slate-200 bg-white">
      {(search || toolbar) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
          {search ? (
            <div className="relative w-full max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(0);
                }}
                placeholder="Cari..."
                className={clsx(inputCls, "pl-9")}
              />
            </div>
          ) : (
            <div />
          )}
          {toolbar && <div className="flex flex-wrap items-center gap-2">{toolbar}</div>}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-left text-[11px] font-medium uppercase tracking-wide text-slate-500">
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={clsx("px-4 py-2.5 whitespace-nowrap", c.align === "right" && "text-right", c.align === "center" && "text-center", c.className)}
                >
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody ref={tbody}>
            {slice.map((r) => (
              <tr
                key={r.id}
                onClick={onRowClick ? () => onRowClick(r) : undefined}
                className={clsx("border-b border-slate-100 last:border-0 hover:bg-slate-50/80", onRowClick && "cursor-pointer")}
              >
                {columns.map((c) => (
                  <td
                    key={c.key}
                    className={clsx("px-4 py-3 align-middle text-[13px]", c.align === "right" && "text-right tabular-nums", c.align === "center" && "text-center", c.className)}
                  >
                    {c.render(r)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          {showFooter && filtered.length > 0 && (
            <tfoot>
              <tr className="border-t border-slate-200 bg-slate-50 font-semibold">
                {columns.map((c) => (
                  <td key={c.key} className={clsx("px-4 py-2.5", c.align === "right" && "text-right tabular-nums")}>
                    {c.footer}
                  </td>
                ))}
              </tr>
            </tfoot>
          )}
        </table>
        {slice.length === 0 && <EmptyState text={empty} />}
      </div>
      {filtered.length > pageSize && (
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2.5 text-xs text-slate-500">
          <span>
            {cur * pageSize + 1}-{Math.min(filtered.length, (cur + 1) * pageSize)} dari {filtered.length} data
          </span>
          <div className="flex items-center gap-1">
            <IconButton icon={ChevronLeft} title="Sebelumnya" disabled={cur === 0} onClick={() => setPage(cur - 1)} />
            <span className="px-2 font-medium">
              {cur + 1} / {pages}
            </span>
            <IconButton icon={ChevronRight} title="Berikutnya" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)} />
          </div>
        </div>
      )}
    </div>
  );
}

export function EmptyState({ text, icon: Icon = Inbox }: { text: string; icon?: LucideIcon }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-slate-400">
      <Icon className="h-8 w-8 stroke-[1.25] text-slate-300" />
      <p className="text-sm">{text}</p>
    </div>
  );
}

export function KV({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-0.5 text-[13px] font-medium text-slate-900 [overflow-wrap:anywhere]">{children}</div>
    </div>
  );
}
