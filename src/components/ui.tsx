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
        "inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-all active:scale-[.97] disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap",
        size === "sm" ? "h-8 px-2.5 text-xs" : "h-9 px-3.5 text-sm",
        {
          primary: "bg-brand-600 text-white hover:bg-brand-700 shadow-sm shadow-brand-600/20",
          secondary: "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50",
          ghost: "text-slate-600 hover:bg-slate-100",
          danger: "bg-rose-600 text-white hover:bg-rose-700",
          success: "bg-emerald-600 text-white hover:bg-emerald-700",
          warning: "bg-amber-500 text-white hover:bg-amber-600",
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
        "inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors disabled:opacity-40 disabled:pointer-events-none",
        {
          slate: "text-slate-500 hover:bg-slate-100 hover:text-slate-800",
          rose: "text-rose-500 hover:bg-rose-50",
          emerald: "text-emerald-600 hover:bg-emerald-50",
          amber: "text-amber-600 hover:bg-amber-50",
          brand: "text-brand-600 hover:bg-brand-50",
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
    <section data-anim className={clsx("rounded-xl border border-slate-200 bg-white shadow-sm", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
          <div>
            {title && <h3 className="text-sm font-semibold text-slate-800">{title}</h3>}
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
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-md shadow-brand-600/25">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">{title}</h1>
          {description && <p className="text-sm text-slate-500">{description}</p>}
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
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  format: (v: number) => string;
  hint?: ReactNode;
  tone?: "brand" | "emerald" | "amber" | "rose" | "sky" | "violet";
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    animateCount(ref.current, value, format);
  }, [value, format]);
  const tones = {
    brand: "bg-brand-50 text-brand-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    rose: "bg-rose-50 text-rose-600",
    sky: "bg-sky-50 text-sky-600",
    violet: "bg-violet-50 text-violet-600",
  };
  return (
    <div data-anim className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
          <div ref={ref} className="mt-1.5 truncate text-xl font-bold text-slate-900 tabular-nums">
            {format(value)}
          </div>
        </div>
        <div className={clsx("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", tones[tone])}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {hint && <div className="mt-2 text-xs text-slate-500">{hint}</div>}
    </div>
  );
}

/* ---------- Badge ---------- */
export type Tone = "slate" | "brand" | "emerald" | "amber" | "rose" | "sky" | "violet";
export function Badge({ tone = "slate", children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset whitespace-nowrap",
        {
          slate: "bg-slate-50 text-slate-600 ring-slate-200",
          brand: "bg-brand-50 text-brand-700 ring-brand-200",
          emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
          amber: "bg-amber-50 text-amber-700 ring-amber-200",
          rose: "bg-rose-50 text-rose-700 ring-rose-200",
          sky: "bg-sky-50 text-sky-700 ring-sky-200",
          violet: "bg-violet-50 text-violet-700 ring-violet-200",
        }[tone],
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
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
  size?: "sm" | "md" | "lg" | "xl";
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
      <div ref={backdrop} className="fixed inset-0 bg-slate-900/50 backdrop-blur-[2px]" onClick={onClose} />
      <div
        ref={panel}
        className={clsx(
          "relative w-full rounded-2xl bg-white shadow-2xl",
          { sm: "max-w-md", md: "max-w-2xl", lg: "max-w-4xl", xl: "max-w-6xl" }[size],
        )}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <IconButton icon={X} title="Tutup" onClick={onClose} />
        </div>
        <div className="max-h-[70vh] overflow-y-auto px-6 py-5">{children}</div>
        {footer && (
          <div className="flex justify-end gap-2 rounded-b-2xl border-t border-slate-100 bg-slate-50/60 px-6 py-3.5">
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
        "min-w-64 rounded-lg px-4 py-3 text-sm font-medium text-white shadow-lg",
        { success: "bg-emerald-600", error: "bg-rose-600", info: "bg-slate-800" }[t.tone],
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
      <span className="mb-1 block text-xs font-semibold text-slate-600">
        {label}
        {required && <span className="text-rose-500"> *</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>}
    </label>
  );
}
const inputCls =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 disabled:bg-slate-50 disabled:text-slate-500";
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
export function Select({
  options,
  placeholder,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
  options: { value: string; label: string }[];
  placeholder?: string;
}) {
  return (
    <select {...props} className={clsx(inputCls, "pr-8", props.className)}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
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
    <div className="inline-flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1">
      {tabs.map((t) => (
        <button
          key={t.value}
          onClick={() => onChange(t.value)}
          className={clsx(
            "rounded-md px-3 py-1.5 text-xs font-semibold transition",
            value === t.value ? "bg-white text-brand-700 shadow-sm" : "text-slate-500 hover:text-slate-700",
          )}
        >
          {t.label}
          {t.count !== undefined && (
            <span className={clsx("ml-1.5 rounded-full px-1.5 text-[10px]", value === t.value ? "bg-brand-100" : "bg-slate-200")}>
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
    <div data-anim className="rounded-xl border border-slate-200 bg-white shadow-sm">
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
            <tr className="border-b border-slate-100 bg-slate-50/70 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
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
                className={clsx("border-b border-slate-50 last:border-0 hover:bg-brand-50/30", onRowClick && "cursor-pointer")}
              >
                {columns.map((c) => (
                  <td
                    key={c.key}
                    className={clsx("px-4 py-2.5 align-middle", c.align === "right" && "text-right tabular-nums", c.align === "center" && "text-center", c.className)}
                  >
                    {c.render(r)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          {showFooter && filtered.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50 font-semibold">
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
      <Icon className="h-10 w-10 stroke-[1.25]" />
      <p className="text-sm">{text}</p>
    </div>
  );
}

export function KV({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</div>
      <div className="mt-0.5 text-sm font-medium text-slate-800 [overflow-wrap:anywhere]">{children}</div>
    </div>
  );
}
