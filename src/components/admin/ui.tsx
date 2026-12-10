import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export const inp =
  "h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-fg placeholder:text-muted/60 focus:border-brand disabled:opacity-60";
export const area = "w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-fg focus:border-brand";
export const btn =
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-lg bg-brand px-4 text-sm font-semibold text-brand-fg transition hover:brightness-110 disabled:opacity-50";
export const btnGhost =
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-line bg-surface px-4 text-sm font-medium text-fg transition hover:border-brand disabled:opacity-50";
export const btnDanger =
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-danger/50 bg-surface px-4 text-sm font-medium text-danger transition hover:bg-danger/10 disabled:opacity-50";
export const btnSm = "!h-8 !px-3 !text-xs";

export function Card({ children, className, title, action }: { children: ReactNode; className?: string; title?: ReactNode; action?: ReactNode }) {
  return (
    <section className={cn("rounded-2xl border border-line bg-surface p-5 shadow-sm", className)}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-base font-bold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function PageTitle({ title, sub, actions }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {sub && <p className="mt-1 text-sm text-muted">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const TONES: Record<string, string> = {
  published: "bg-ok/15 text-ok",
  approved: "bg-ok/15 text-ok",
  review: "bg-warn/15 text-warn",
  under_review: "bg-warn/15 text-warn",
  interview_scheduled: "bg-brand/15 text-brand",
  draft: "bg-surface-2 text-muted",
  new: "bg-brand/15 text-brand",
  not_translated: "bg-danger/10 text-danger",
  rejected: "bg-danger/10 text-danger",
  archived: "bg-surface-2 text-muted",
};

export function Badge({ tone, children }: { tone: string; children: ReactNode }) {
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", TONES[tone] ?? "bg-surface-2 text-muted")}>{children}</span>;
}

export function Field({ label, children, hint, className }: { label: ReactNode; children: ReactNode; hint?: ReactNode; className?: string }) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1 block text-xs font-semibold text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function TableWrap({ children }: { children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
      <table className="w-full text-sm [&_td]:border-t [&_td]:border-line [&_td]:px-4 [&_td]:py-3 [&_td]:text-start [&_th]:px-4 [&_th]:py-3 [&_th]:text-start [&_th]:text-xs [&_th]:font-semibold [&_th]:uppercase [&_th]:tracking-wide [&_th]:text-muted">
        {children}
      </table>
    </div>
  );
}
