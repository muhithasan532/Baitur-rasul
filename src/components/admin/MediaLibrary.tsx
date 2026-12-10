"use client";

import { useCallback, useEffect, useState } from "react";
import { FileText, Loader2, Trash2, Upload } from "lucide-react";
import { deleteMedia, updateMedia } from "@/app/admin/actions";
import { Card, btn, btnDanger, btnGhost, inp } from "./ui";
import { L3Field, Msg, uploadMedia, useRun, type MediaItem } from "./bits";

const fmtSize = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`);

export function MediaLibrary() {
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [kind, setKind] = useState<"" | "image" | "document">("");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<MediaItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const { pending, msg, run } = useRun();

  const load = useCallback(async () => {
    const r = await fetch(`/api/admin/media?kind=${kind}&q=${encodeURIComponent(q)}`);
    const j = await r.json();
    setItems(j.items ?? []);
  }, [kind, q]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  async function doUpload(files: FileList | null, replaceId?: number) {
    if (!files?.length) return;
    setBusy(true);
    setErr("");
    try {
      for (const f of Array.from(files)) {
        const m = await uploadMedia(f, replaceId);
        if (replaceId) setSel(m);
      }
      await load();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <div>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search files…" className={`${inp} max-w-xs`} />
          <select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} className={`${inp} w-auto`} aria-label="Type">
            <option value="">All</option>
            <option value="image">Images</option>
            <option value="document">Documents</option>
          </select>
          <label className={`${btn} cursor-pointer`}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} Upload
            <input type="file" multiple className="sr-only" accept="image/*,.pdf,.doc,.docx,.xls,.xlsx" onChange={(e) => { doUpload(e.target.files); e.target.value = ""; }} />
          </label>
        </div>
        {err && <p role="alert" className="mb-3 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{err}</p>}
        {items === null ? (
          <Loader2 className="size-5 animate-spin" />
        ) : items.length === 0 ? (
          <Card><p className="text-sm text-muted">No files uploaded yet. Allowed: JPG, PNG, WebP, GIF, PDF, DOC(X), XLS(X) up to 12 MB.</p></Card>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {items.map((m) => (
              <li key={m.id}>
                <button type="button" onClick={() => setSel(m)} className={`block w-full overflow-hidden rounded-xl border bg-surface text-start ${sel?.id === m.id ? "border-brand ring-2 ring-brand/30" : "border-line hover:border-brand"}`}>
                  <span className="grid aspect-[4/3] place-items-center bg-surface-2">
                    {m.kind === "image" ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={m.url} alt={m.alt.en || m.originalName} loading="lazy" className="size-full object-cover" />
                    ) : (
                      <FileText className="size-10 text-muted" />
                    )}
                  </span>
                  <span className="block truncate px-3 pt-2 text-sm font-medium">{m.originalName}</span>
                  <span className="block px-3 pb-2 text-xs text-muted">{fmtSize(m.size)} · {m.mime.split("/")[1]}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Card title="File details" className="h-fit lg:sticky lg:top-20">
        {!sel ? (
          <p className="text-sm text-muted">Select a file to edit its metadata, replace it or delete it.</p>
        ) : (
          <div className="space-y-4" key={sel.id}>
            {sel.kind === "image" && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={sel.url} alt="" className="max-h-48 w-full rounded-lg border border-line object-contain" />
            )}
            <div>
              <p className="break-all text-sm font-semibold">{sel.originalName}</p>
              <input readOnly value={sel.url} dir="ltr" onFocus={(e) => e.currentTarget.select()} className={`${inp} mt-2 text-xs`} aria-label="URL" />
            </div>
            <L3Field label="Alt text / description" value={sel.alt} onChange={(v) => setSel({ ...sel, alt: v })} />
            <L3Field label="Title" value={sel.title} onChange={(v) => setSel({ ...sel, title: v })} />
            <Msg msg={msg} />
            <div className="flex flex-wrap gap-2">
              <button className={btn} disabled={pending} onClick={() => run(() => updateMedia(sel.id, sel.alt, sel.title), "Saved", load)}>Save</button>
              <label className={`${btnGhost} cursor-pointer`}>
                Replace file
                <input type="file" className="sr-only" onChange={(e) => { doUpload(e.target.files, sel.id); e.target.value = ""; }} />
              </label>
              <button
                className={btnDanger}
                disabled={pending}
                onClick={() => {
                  if (confirm("Delete this file permanently?")) run(() => deleteMedia(sel.id), "Deleted", () => { setSel(null); load(); });
                }}
              >
                <Trash2 className="size-4" /> Delete
              </button>
            </div>
            <p className="text-xs text-muted">Deletion is blocked while the file is used by a page, item, gallery image, document or setting.</p>
          </div>
        )}
      </Card>
    </div>
  );
}
