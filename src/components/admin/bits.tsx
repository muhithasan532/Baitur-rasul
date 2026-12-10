"use client";

import { useCallback, useEffect, useState, useTransition, type ReactNode } from "react";
import { FileText, ImageIcon, Loader2, Upload, X } from "lucide-react";
import { LOCALES, LOCALE_META, type Locale, type TranslationStatus } from "@/i18n/config";
import { useI18n } from "@/components/I18nProvider";
import type { Result } from "@/app/admin/actions";
import { cn } from "@/lib/utils";
import { area, btn, btnGhost, inp } from "./ui";

export type MediaItem = { id: number; url: string; originalName: string; mime: string; size: number; kind: string; alt: Record<string, string>; title: Record<string, string> };

export function useRun() {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const run = (fn: () => Promise<Result>, okText = "Saved", after?: (r: Extract<Result, { ok: true }>) => void) =>
    start(async () => {
      try {
        const r = await fn();
        if (r.ok) {
          setMsg({ ok: true, text: r.message ?? okText });
          after?.(r);
        } else setMsg({ ok: false, text: r.error });
      } catch {
        setMsg({ ok: false, text: "Something went wrong. You may have been signed out or lack permission." });
      }
    });
  return { pending, msg, run, setMsg };
}

export function Msg({ msg }: { msg: { ok: boolean; text: string } | null }) {
  if (!msg) return null;
  return (
    <p role={msg.ok ? "status" : "alert"} className={cn("rounded-lg px-3 py-2 text-sm", msg.ok ? "bg-ok/15 text-ok" : "bg-danger/10 text-danger")}>
      {msg.text}
    </p>
  );
}

/** One input per language (bn / en / ar) with correct direction for each. */
export function L3Field({ label, value, onChange, multiline }: { label: string; value: Record<string, string | undefined>; onChange: (v: Record<string, string>) => void; multiline?: boolean }) {
  return (
    <fieldset className="space-y-1.5">
      <legend className="mb-1 text-xs font-semibold text-muted">{label}</legend>
      {LOCALES.map((l) => {
        const props = {
          lang: l,
          dir: LOCALE_META[l].dir,
          value: value[l] ?? "",
          placeholder: LOCALE_META[l].name,
          onChange: (e: { target: { value: string } }) => onChange({ bn: value.bn ?? "", en: value.en ?? "", ar: value.ar ?? "", [l]: e.target.value }),
          "aria-label": `${label} (${LOCALE_META[l].name})`,
        };
        return multiline ? <textarea key={l} rows={2} className={area} {...props} /> : <input key={l} className={inp} {...props} />;
      })}
    </fieldset>
  );
}

export function LangTabs({ active, onChange, status }: { active: Locale; onChange: (l: Locale) => void; status?: Partial<Record<Locale, string>> }) {
  const { dict } = useI18n();
  return (
    <div role="tablist" className="flex flex-wrap gap-1 border-b border-line">
      {LOCALES.map((l) => (
        <button
          key={l}
          role="tab"
          type="button"
          aria-selected={active === l}
          onClick={() => onChange(l)}
          className={cn("-mb-px flex items-center gap-2 rounded-t-lg border border-b-0 px-4 py-2 text-sm font-semibold", active === l ? "border-line bg-surface text-brand" : "border-transparent text-muted hover:text-fg")}
        >
          <span lang={l}>{LOCALE_META[l].name}</span>
          {status && (
            <span className={cn("size-2 rounded-full", status[l] === "published" ? "bg-ok" : status[l] === "review" ? "bg-warn" : status[l] === "draft" ? "bg-muted" : "bg-danger")} title={dict.admin.tr[(status[l] ?? "not_translated") as keyof typeof dict.admin.tr]} />
          )}
        </button>
      ))}
    </div>
  );
}

export function StatusSelect({ value, onChange }: { value: string; onChange: (v: TranslationStatus) => void }) {
  const { dict } = useI18n();
  return (
    <select value={value} onChange={(e) => onChange(e.target.value as TranslationStatus)} className={cn(inp, "w-auto min-w-40")} aria-label={dict.admin.translationStatus}>
      {(["not_translated", "draft", "review", "published"] as const).map((s) => (
        <option key={s} value={s}>{dict.admin.tr[s]}</option>
      ))}
    </select>
  );
}

/* ------------------------------- media picker ------------------------------- */

async function upload(file: File, replaceId?: number): Promise<MediaItem> {
  const fd = new FormData();
  fd.set("file", file);
  if (replaceId) fd.set("replaceId", String(replaceId));
  const res = await fetch("/api/admin/media", { method: "POST", body: fd });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || "Upload failed");
  return json.item;
}
export { upload as uploadMedia };

export function MediaPicker({ value, onChange, kind = "image", label }: { value: string; onChange: (url: string) => void; kind?: "image" | "document"; label?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      {label && <span className="mb-1 block text-xs font-semibold text-muted">{label}</span>}
      <div className="flex items-center gap-2">
        {kind === "image" && (
          <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-surface-2">
            {value ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={value} alt="" className="size-full object-cover" />
            ) : (
              <ImageIcon className="size-4 text-muted" />
            )}
          </span>
        )}
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="/path or https://…" dir="ltr" className={inp} />
        <button type="button" className={btnGhost} onClick={() => setOpen(true)}>Library</button>
        {value && (
          <button type="button" className={btnGhost} onClick={() => onChange("")} aria-label="Clear"><X className="size-4" /></button>
        )}
      </div>
      {open && <MediaModal kind={kind} onClose={() => setOpen(false)} onPick={(m) => { onChange(m.url); setOpen(false); }} />}
    </div>
  );
}

function MediaModal({ kind, onClose, onPick }: { kind: "image" | "document"; onClose: () => void; onPick: (m: MediaItem) => void }) {
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const load = useCallback(async () => {
    const r = await fetch(`/api/admin/media?kind=${kind}&q=${encodeURIComponent(q)}`);
    const j = await r.json();
    setItems(j.items ?? []);
  }, [kind, q]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);
  return (
    <div className="fixed inset-0 z-[90] grid place-items-center bg-black/50 p-4" role="dialog" aria-modal="true">
      <div className="flex max-h-[85dvh] w-full max-w-3xl flex-col rounded-2xl border border-line bg-surface shadow-xl">
        <div className="flex items-center gap-2 border-b border-line p-4">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className={inp} />
          <label className={cn(btn, "cursor-pointer whitespace-nowrap")}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} Upload
            <input
              type="file"
              className="sr-only"
              accept={kind === "image" ? "image/*" : ".pdf,.doc,.docx,.xls,.xlsx"}
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setBusy(true);
                setErr("");
                try {
                  onPick(await upload(f));
                } catch (x) {
                  setErr((x as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            />
          </label>
          <button type="button" onClick={onClose} className={btnGhost} aria-label="Close"><X className="size-4" /></button>
        </div>
        {err && <p className="px-4 pt-3 text-sm text-danger">{err}</p>}
        <div className="grid flex-1 grid-cols-2 gap-3 overflow-y-auto p-4 sm:grid-cols-3 md:grid-cols-4">
          {items === null && <Loader2 className="size-5 animate-spin" />}
          {items?.length === 0 && <p className="col-span-full text-sm text-muted">No files yet. Upload one.</p>}
          {items?.map((m) => (
            <button key={m.id} type="button" onClick={() => onPick(m)} className="group overflow-hidden rounded-xl border border-line text-start hover:border-brand">
              <span className="grid aspect-square place-items-center bg-surface-2">
                {m.kind === "image" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={m.url} alt={m.alt.en || m.originalName} className="size-full object-cover" />
                ) : (
                  <FileText className="size-8 text-muted" />
                )}
              </span>
              <span className="block truncate px-2 py-1.5 text-xs">{m.originalName}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
