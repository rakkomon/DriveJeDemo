"use client";
// The one shared component set for every school-portal page (revision 3).
// Rules: every action is a button (primary, secondary, danger, icon). No underlined text links; navigation that
// looks like an action is a LinkButton. Breadcrumbs are replaced by BackButton. These components take already
// translated strings: pages get them from useStaffCopy().t so each string shows one language at a time.
import LaneDash from "./LaneDash";
import Link from "next/link";
import { useEffect, useId, useRef } from "react";

const cx = (...parts) => parts.filter(Boolean).join(" ");

const BUTTON_BASE = "inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border px-5 py-2.5 text-[13px] font-semibold no-underline transition focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-brand-blue disabled:cursor-not-allowed disabled:opacity-45";
export const BUTTON_VARIANTS = {
  primary: "border-black bg-black text-brand-yellow",
  secondary: "border-black/15 bg-white text-black hover:bg-brand-cream",
  danger: "border-[#d9b0a7] bg-[#fff1ed] text-[#9d3325]",
  dangerSolid: "border-[#9d3325] bg-[#9d3325] text-white",
};
export function buttonClass({ variant = "primary", size = "md", icon = false, className } = {}) {
  return cx(BUTTON_BASE, BUTTON_VARIANTS[variant] || BUTTON_VARIANTS.primary, size === "sm" && "min-h-[34px] px-3 py-1.5", icon && (size === "sm" ? "w-[34px] min-w-[34px] !px-0" : "w-10 min-w-10 !px-0"), className);
}

export function Button({ variant = "primary", size = "md", className, type = "button", ...props }) {
  return <button type={type} className={buttonClass({ variant, size, className })} {...props} />;
}
export function IconButton({ label, variant = "secondary", size = "md", className, children, ...props }) {
  return <button type="button" aria-label={label} title={label} className={buttonClass({ variant, size, icon: true, className })} {...props}>{children}</button>;
}
// A link that is drawn and named like a button. Use for navigation; never for an inline underlined link.
export function LinkButton({ href, variant = "secondary", size = "md", className, ...props }) {
  return <Link href={href} className={buttonClass({ variant, size, className })} {...props} />;
}
export function BackButton({ href, children }) {
  return <LinkButton href={href} size="sm"><span aria-hidden="true">←</span>{children}</LinkButton>;
}

export function PageHeader({ eyebrow, title, description, actions, back, badge }) {
  return <div className="mb-6 flex flex-wrap items-end justify-between gap-5">
    <div className="min-w-0">
      {back && <div className="mb-3.5">{back}</div>}
      {eyebrow && <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><LaneDash />{eyebrow}</p>}
      <h1 className="font-display text-3xl font-semibold sm:text-4xl tracking-tight">{title}{badge && <span className="ml-3 align-middle">{badge}</span>}</h1>
      {description && <p className="mt-2 max-w-3xl text-[13px] text-brand-muted">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
  </div>;
}

export function Card({ title, aside, children, className, as: Tag = "section", ...rest }) {
  return <Tag {...rest} className={cx("rounded-[18px] border border-black/10 bg-white p-5 sm:p-6", className)}>
    {(title || aside) && <div className="mb-4 flex flex-wrap items-center justify-between gap-3">{title && <h2 className="font-display text-xl font-semibold tracking-tight">{title}</h2>}{aside && <div className="text-xs text-brand-muted">{aside}</div>}</div>}
    {children}
  </Tag>;
}
export function StatCard({ label, value, sub, accent = false, unavailable = false }) {
  return <article className={cx("min-h-[112px] rounded-[18px] border p-[18px] shadow-soft", accent ? "border-[#d7bd55] bg-brand-yellow" : "border-black/10 bg-white")}>
    <p className={cx("text-xs font-semibold", accent ? "text-[#2a2410]" : "text-brand-muted")}>{label}</p>
    <p className={cx("mt-2 font-display text-[28px] font-extrabold tracking-tight tabular-nums", unavailable && "text-brand-muted")}>{value}</p>
    {sub && <p className={cx("mt-1.5 text-[11px]", accent ? "text-[#2a2410]" : "text-brand-muted")}>{sub}</p>}
  </article>;
}
export function StatGrid({ children }) { return <div className="mb-5 grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">{children}</div>; }

const CHIP_TONES = {
  neutral: "border-black/15 bg-white",
  dark: "border-[#1c1c1c] bg-[#1c1c1c] text-brand-yellow",
  yellow: "border-[#d7bd55] bg-brand-cream",
  orange: "border-[#dbad75] bg-[#fff0df] text-[#754413]",
  red: "border-[#d9b0a7] bg-[#fff1ed] text-[#9d3325]",
  blue: "border-[#b8cbe0] bg-[#eef3fa] text-[#275289]",
  plain: "border-dashed border-black/20 bg-white text-brand-muted",
  reversed: "border-[#d9b0a7] bg-[#fff1ed] text-[#9d3325] line-through",
};
// Status is always a word, never colour alone.
export function StatusChip({ tone = "neutral", children, className }) {
  return <span className={cx("inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold", CHIP_TONES[tone] || CHIP_TONES.neutral, className)}>{children}</span>;
}
export const Badge = StatusChip;

export function PillTabs({ tabs, value, onChange, label, className }) {
  return <div role="tablist" aria-label={label} className={cx("mb-5 flex flex-wrap gap-2", className)}>
    {tabs.map(tab => {
      const active = tab.key === value, classes = cx("inline-flex items-center rounded-xl border px-4 py-2 text-[13px] font-bold no-underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-4 focus-visible:outline-brand-blue", active ? "border-black bg-black text-brand-yellow" : "border-black/15 bg-white hover:bg-brand-cream");
      const content = <>{tab.label}{tab.count !== undefined && <em className="ml-2 text-[11px] not-italic opacity-70">{tab.count}</em>}</>;
      return tab.href
        ? <Link key={tab.key} href={tab.href} className={classes} aria-current={active ? "page" : undefined}>{content}</Link>
        : <button key={tab.key} type="button" role="tab" aria-selected={active} className={classes} onClick={() => onChange?.(tab.key)}>{content}</button>;
    })}
  </div>;
}

export function DataTable({ columns, rows, rowKey = row => row.id, empty, className }) {
  if (!rows.length && empty) return empty;
  return <div className={cx("overflow-auto", className)}><table className="w-full border-collapse text-[13px]">
    <thead><tr>{columns.map(c => <th key={c.key} scope="col" className={cx("whitespace-nowrap bg-brand-paper px-2.5 py-3 text-left text-xs font-semibold text-brand-muted", c.align === "right" && "text-right")}>{c.header}</th>)}</tr></thead>
    <tbody>{rows.map(row => <tr key={rowKey(row)} className="border-b border-black/10 last:border-0 hover:bg-brand-cream">{columns.map(c => <td key={c.key} className={cx("px-2.5 py-3.5 align-middle", c.align === "right" && "text-right", c.className)}>{c.render ? c.render(row) : row[c.key]}</td>)}</tr>)}</tbody>
  </table></div>;
}
export function RowActions({ children }) { return <div className="flex flex-wrap justify-end gap-1.5">{children}</div>; }
export function Person({ name, sub }) {
  const initials = String(name || "?").split(/\s+/).map(p => p[0]).join("").slice(0, 2).toUpperCase();
  return <div className="flex items-center gap-2.5"><span aria-hidden="true" className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full bg-brand-cream text-xs font-extrabold">{initials}</span><div className="min-w-0"><strong className="block font-bold">{name}</strong>{sub && <small className="mt-0.5 block text-[10px] text-brand-muted">{sub}</small>}</div></div>;
}

const CONTROL = "min-h-[42px] w-full rounded-[10px] border border-black/15 bg-white px-3 py-2.5 text-[13px] font-normal focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-brand-blue read-only:bg-[#f6f5f0] read-only:font-bold disabled:opacity-60";
export function Field({ label, hint, error, children, className }) {
  return <label className={cx("grid gap-1.5 text-xs font-semibold", className)}>{label}{children}{hint && !error && <span className="text-[10px] font-normal text-brand-muted">{hint}</span>}{error && <span role="alert" className="text-[11px] font-semibold text-[#9d3325]">{error}</span>}</label>;
}
export function TextInput({ className, invalid, ...props }) { return <input className={cx(CONTROL, invalid && "border-[#d9b0a7] bg-[#fff1ed]", className)} aria-invalid={invalid || undefined} {...props} />; }
export function Select({ className, children, ...props }) { return <select className={cx(CONTROL, className)} {...props}>{children}</select>; }
export function Textarea({ className, ...props }) { return <textarea className={cx(CONTROL, className)} {...props} />; }
// A value the server generated or computed: shown, never typed.
export function ReadOnlyField({ label, value, hint }) {
  return <Field label={label} hint={hint}><TextInput readOnly value={value} /></Field>;
}
export function Checkbox({ label, ...props }) {
  return <label className="inline-flex items-center gap-2.5 rounded-[10px] border border-black/15 bg-white px-3 py-2.5 text-xs"><input type="checkbox" className="h-4 w-4 accent-black" {...props} />{label}</label>;
}

export function Notice({ tone = "info", title, children, role }) {
  return <div role={role || (tone === "error" ? "alert" : undefined)} className={cx("rounded-xl border px-4 py-3.5 text-xs leading-6", tone === "error" ? "border-[#d9b0a7] bg-[#fff1ed] text-[#7b2c21]" : "border-[#d7bd55] bg-brand-cream")}>{title && <strong className="block font-bold">{title}</strong>}{children}</div>;
}
export function EmptyState({ title, body, action }) {
  return <div className="px-5 py-12 text-center"><h3 className="font-display text-base font-bold">{title}</h3>{body && <p className="mx-auto mb-5 mt-3 max-w-md text-[13px] text-brand-muted">{body}</p>}{action}</div>;
}
export function ErrorState({ title, body, retryLabel, onRetry }) {
  return <Notice tone="error" title={title}>{body}{onRetry && <div className="mt-3"><Button size="sm" variant="secondary" onClick={onRetry}>{retryLabel}</Button></div>}</Notice>;
}

// Right-hand drawer: modal dialog, closes on Escape or scrim, focuses its first field, returns focus on close.
export function Drawer({ open, onClose, title, description, children, footer, wide = false, closeLabel }) {
  const ref = useRef(null), titleId = useId(), returnTo = useRef(null), closeRef = useRef(onClose);
  closeRef.current = onClose; // the effect below must depend only on `open`, or every re-render would steal focus back to the first field
  useEffect(() => {
    if (!open) return undefined;
    returnTo.current = document.activeElement;
    const node = ref.current, first = node?.querySelector("[data-drawer-body] input:not([readonly]),[data-drawer-body] select,[data-drawer-body] textarea") || node?.querySelector("[data-drawer-footer] button:not(:disabled)") || node?.querySelector("button");
    first?.focus();
    function onKey(event) {
      if (event.key === "Escape") closeRef.current();
      if (event.key === "Tab" && node) {
        const items = [...node.querySelectorAll("a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled)")];
        if (!items.length) return;
        const firstItem = items[0], lastItem = items.at(-1);
        if (event.shiftKey && document.activeElement === firstItem) { event.preventDefault(); lastItem.focus(); }
        else if (!event.shiftKey && document.activeElement === lastItem) { event.preventDefault(); firstItem.focus(); }
      }
    }
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); returnTo.current?.focus?.(); };
  }, [open]);
  if (!open) return null;
  return <>
    <div className="fixed inset-0 z-40 bg-black/40" onClick={onClose} aria-hidden="true" />
    <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} className={cx("fixed inset-y-0 right-0 z-50 flex w-screen flex-col bg-white shadow-lift", wide ? "sm:w-[min(900px,100vw)]" : "sm:w-[min(480px,100vw)]")}>
      <div className="flex items-start justify-between gap-3 border-b border-black/10 px-6 py-5"><div><h2 id={titleId} className="font-display text-xl font-semibold">{title}</h2>{description && <p className="mt-1.5 text-xs text-brand-muted">{description}</p>}</div><IconButton label={closeLabel} size="sm" onClick={onClose}>×</IconButton></div>
      <div data-drawer-body className="grid flex-1 content-start gap-4 overflow-auto px-6 py-5">{children}</div>
      {footer && <div data-drawer-footer className="flex flex-wrap justify-end gap-2.5 border-t border-black/10 px-6 py-4">{footer}</div>}
    </div>
  </>;
}
// Modal = a centred confirm; kept to one use: destructive confirmations.
export function ConfirmDialog({ open, title, body, confirmLabel, cancelLabel, closeLabel, onConfirm, onCancel, danger = true }) {
  if (!open) return null;
  return <Drawer open onClose={onCancel} title={title} description={body} closeLabel={closeLabel} footer={<><Button variant="secondary" onClick={onCancel}>{cancelLabel}</Button><Button variant={danger ? "dangerSolid" : "primary"} onClick={onConfirm}>{confirmLabel}</Button></>} />;
}
export function Stack({ children, className }) { return <div className={cx("grid gap-4", className)}>{children}</div>; }
export function Segmented({ options, value, onChange, label }) {
  return <div role="group" aria-label={label} className="inline-flex rounded-full border border-black/15 bg-white p-0.5">{options.map(o => <button key={o.key} type="button" aria-pressed={o.key === value} onClick={() => onChange(o.key)} className={cx("min-h-7 rounded-full px-3 text-[11px] font-extrabold", o.key === value ? (o.tone === "danger" ? "bg-[#9d3325] text-white" : "bg-black text-brand-yellow") : "")}>{o.label}</button>)}</div>;
}
export function IdChip({ children }) { return <span className="whitespace-nowrap rounded-md border border-black/10 bg-brand-paper px-1.5 py-0.5 font-mono text-[11px]">{children}</span>; }
