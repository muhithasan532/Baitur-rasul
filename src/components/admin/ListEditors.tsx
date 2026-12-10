"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { deleteCategory, deleteDocument, deleteGalleryImage, saveCategory, saveDocument, saveGalleryImage, saveNavigation } from "@/app/admin/actions";
import { useI18n } from "@/components/I18nProvider";
import { Card, Field, btn, btnDanger, btnGhost, btnSm, inp } from "./ui";
import { L3Field, MediaPicker, Msg, useRun } from "./bits";

type L3 = Record<string, string | undefined>;

/* -------------------------------- documents -------------------------------- */
export type DocRow = { id?: number; title: L3; description: L3; url: string; category: string; isActive: boolean; sortOrder: number };

function DocItem({ init }: { init: DocRow }) {
  const router = useRouter();
  const { dict } = useI18n();
  const [d, setD] = useState(init);
  const { pending, msg, run } = useRun();
  return (
    <Card>
      <div className="grid gap-4 md:grid-cols-2">
        <L3Field label={dict.admin.title} value={d.title} onChange={(title) => setD({ ...d, title })} />
        <L3Field label="Description" value={d.description} onChange={(description) => setD({ ...d, description })} />
        <div className="md:col-span-2"><MediaPicker kind="document" label="File (PDF / DOC / XLS)" value={d.url} onChange={(url) => setD({ ...d, url })} /></div>
        <Field label="Category"><input className={inp} value={d.category} onChange={(e) => setD({ ...d, category: e.target.value })} /></Field>
        <Field label="Sort order"><input type="number" dir="ltr" className={inp} value={d.sortOrder} onChange={(e) => setD({ ...d, sortOrder: Number(e.target.value) || 0 })} /></Field>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-[var(--brand)]" checked={d.isActive} onChange={(e) => setD({ ...d, isActive: e.target.checked })} /> {dict.admin.active}</label>
        <button className={btn} disabled={pending} onClick={() => run(() => saveDocument(d), dict.admin.saved, () => router.refresh())}>{dict.admin.save}</button>
        {d.id && <button className={btnDanger} disabled={pending} onClick={() => confirm(dict.admin.confirmDelete) && run(() => deleteDocument(d.id!), "Deleted", () => router.refresh())}><Trash2 className="size-4" /></button>}
        <Msg msg={msg} />
      </div>
    </Card>
  );
}

export function DocumentsEditor({ docs }: { docs: DocRow[] }) {
  const [adding, setAdding] = useState(false);
  return (
    <div className="space-y-4">
      <button className={btn} onClick={() => setAdding(true)} disabled={adding}><Plus className="size-4" /> Add document</button>
      {adding && <DocItem init={{ title: {}, description: {}, url: "", category: "general", isActive: true, sortOrder: docs.length + 1 }} />}
      {docs.map((d) => <DocItem key={d.id} init={d} />)}
    </div>
  );
}

/* --------------------------------- gallery --------------------------------- */
export type ImgRow = { id?: number; categoryId: number | null; url: string; alt: L3; caption: L3; isDemo: boolean; sortOrder: number };
export type CatRow = { id?: number; slug: string; title: L3; sortOrder: number };

function CatItem({ init }: { init: CatRow }) {
  const router = useRouter();
  const { dict } = useI18n();
  const [c, setC] = useState(init);
  const { pending, msg, run } = useRun();
  return (
    <div className="rounded-xl border border-line p-3">
      <L3Field label="Category name" value={c.title} onChange={(title) => setC({ ...c, title })} />
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input className={`${inp} w-32`} dir="ltr" placeholder="slug" value={c.slug} onChange={(e) => setC({ ...c, slug: e.target.value })} aria-label="Slug" />
        <input className={`${inp} w-20`} dir="ltr" type="number" value={c.sortOrder} onChange={(e) => setC({ ...c, sortOrder: Number(e.target.value) || 0 })} aria-label="Order" />
        <button className={`${btn} ${btnSm}`} disabled={pending} onClick={() => run(() => saveCategory(c), dict.admin.saved, () => router.refresh())}>{dict.admin.save}</button>
        {c.id && <button className={`${btnDanger} ${btnSm}`} disabled={pending} onClick={() => confirm(dict.admin.confirmDelete) && run(() => deleteCategory(c.id!), "Deleted", () => router.refresh())}><Trash2 className="size-3.5" /></button>}
      </div>
      <div className="mt-2"><Msg msg={msg} /></div>
    </div>
  );
}

function ImgItem({ init, cats }: { init: ImgRow; cats: { id: number; label: string }[] }) {
  const router = useRouter();
  const { dict } = useI18n();
  const [i, setI] = useState(init);
  const { pending, msg, run } = useRun();
  return (
    <Card>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="md:col-span-2"><MediaPicker label="Image" value={i.url} onChange={(url) => setI({ ...i, url })} /></div>
        <L3Field label="Alt text (required for accessibility)" value={i.alt} onChange={(alt) => setI({ ...i, alt })} />
        <L3Field label="Caption" value={i.caption} onChange={(caption) => setI({ ...i, caption })} />
        <Field label="Category">
          <select className={inp} value={i.categoryId ?? ""} onChange={(e) => setI({ ...i, categoryId: e.target.value ? Number(e.target.value) : null })}>
            <option value="">—</option>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </Field>
        <Field label="Sort order"><input type="number" dir="ltr" className={inp} value={i.sortOrder} onChange={(e) => setI({ ...i, sortOrder: Number(e.target.value) || 0 })} /></Field>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-[var(--brand)]" checked={i.isDemo} onChange={(e) => setI({ ...i, isDemo: e.target.checked })} /> Demo / stock photograph (shows a “Demo image” badge)</label>
        <button className={btn} disabled={pending} onClick={() => run(() => saveGalleryImage(i), dict.admin.saved, () => router.refresh())}>{dict.admin.save}</button>
        {i.id && <button className={btnDanger} disabled={pending} onClick={() => confirm(dict.admin.confirmDelete) && run(() => deleteGalleryImage(i.id!), "Deleted", () => router.refresh())}><Trash2 className="size-4" /></button>}
        <Msg msg={msg} />
      </div>
    </Card>
  );
}

export function GalleryEditor({ cats, images }: { cats: CatRow[]; images: ImgRow[] }) {
  const [addImg, setAddImg] = useState(false);
  const [addCat, setAddCat] = useState(false);
  const { locale } = useI18n();
  const catOpts = cats.filter((c) => c.id).map((c) => ({ id: c.id!, label: c.title[locale] || c.title.bn || c.title.en || c.slug }));
  return (
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <Card title="Categories">
        <div className="space-y-3">
          {cats.map((c) => <CatItem key={c.id} init={c} />)}
          {addCat && <CatItem init={{ slug: "", title: {}, sortOrder: cats.length + 1 }} />}
          <button className={btnGhost} onClick={() => setAddCat(true)} disabled={addCat}><Plus className="size-4" /> Add category</button>
        </div>
      </Card>
      <div className="space-y-4">
        <button className={btn} onClick={() => setAddImg(true)} disabled={addImg}><Plus className="size-4" /> Add image</button>
        {addImg && <ImgItem init={{ categoryId: null, url: "", alt: {}, caption: {}, isDemo: false, sortOrder: images.length + 1 }} cats={catOpts} />}
        {images.map((i) => <ImgItem key={i.id} init={i} cats={catOpts} />)}
      </div>
    </div>
  );
}

/* ------------------------------- navigation ------------------------------- */
type NavRow = { key: number; label: L3; href: string; visible: boolean; parentKey: number | null };
export type NavInit = { id: number; label: L3; href: string; visible: boolean; parentId: number | null };

function NavEditor({ menu, init }: { menu: "header" | "footer"; init: NavInit[] }) {
  const router = useRouter();
  const { dict, locale } = useI18n();
  const seq = useRef(100000);
  const [rows, setRows] = useState<NavRow[]>(() => init.map((r) => ({ key: r.id, label: r.label, href: r.href, visible: r.visible, parentKey: r.parentId })));
  const { pending, msg, run } = useRun();
  const upd = (k: number, patch: Partial<NavRow>) => setRows((a) => a.map((r) => (r.key === k ? { ...r, ...patch } : r)));
  const move = (i: number, d: number) =>
    setRows((a) => {
      const n = [...a];
      const j = i + d;
      if (j < 0 || j >= n.length) return a;
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  const tops = rows.filter((r) => r.parentKey === null);
  return (
    <Card title={menu === "header" ? "Header menu" : "Footer links"}>
      <ul className="space-y-3">
        {rows.map((r, i) => (
          <li key={r.key} className={`rounded-xl border border-line p-3 ${r.parentKey !== null ? "ms-8 bg-surface-2/50" : ""}`}>
            <div className="grid gap-3 md:grid-cols-2">
              <L3Field label="Label" value={r.label} onChange={(label) => upd(r.key, { label })} />
              <div className="space-y-3">
                <Field label="Link (path like /about, or https://…)"><input dir="ltr" className={inp} value={r.href} onChange={(e) => upd(r.key, { href: e.target.value })} /></Field>
                {menu === "header" && (
                  <Field label="Parent item (dropdown)">
                    <select className={inp} value={r.parentKey ?? ""} onChange={(e) => upd(r.key, { parentKey: e.target.value ? Number(e.target.value) : null })}>
                      <option value="">— top level —</option>
                      {tops.filter((t) => t.key !== r.key).map((t) => <option key={t.key} value={t.key}>{t.label[locale] || t.label.bn || t.href}</option>)}
                    </select>
                  </Field>
                )}
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button className={`${btnGhost} ${btnSm}`} onClick={() => move(i, -1)} aria-label={dict.admin.moveUp}><ArrowUp className="size-3.5" /></button>
              <button className={`${btnGhost} ${btnSm}`} onClick={() => move(i, 1)} aria-label={dict.admin.moveDown}><ArrowDown className="size-3.5" /></button>
              <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-[var(--brand)]" checked={r.visible} onChange={(e) => upd(r.key, { visible: e.target.checked })} /> Visible</label>
              <button className={`${btnDanger} ${btnSm}`} onClick={() => setRows((a) => a.filter((x) => x.key !== r.key).map((x) => (x.parentKey === r.key ? { ...x, parentKey: null } : x)))}><Trash2 className="size-3.5" /></button>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button className={btnGhost} onClick={() => setRows((a) => [...a, { key: ++seq.current, label: {}, href: "/", visible: true, parentKey: null }])}><Plus className="size-4" /> {dict.admin.add}</button>
        <button
          className={btn}
          disabled={pending}
          onClick={() =>
            run(
              () => saveNavigation({ menu, items: rows.map((r) => ({ label: r.label, href: r.href, visible: r.visible, parent: r.parentKey === null ? null : rows.findIndex((x) => x.key === r.parentKey) })) }),
              dict.admin.saved,
              () => router.refresh(),
            )
          }
        >
          {dict.admin.save}
        </button>
        <Msg msg={msg} />
      </div>
    </Card>
  );
}

export function NavigationEditor({ header, footer }: { header: NavInit[]; footer: NavInit[] }) {
  const [tab, setTab] = useState<"header" | "footer">("header");
  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        {(["header", "footer"] as const).map((t) => (
          <button key={t} className={tab === t ? btn : btnGhost} onClick={() => setTab(t)}>{t === "header" ? "Header" : "Footer"}</button>
        ))}
      </div>
      {tab === "header" ? <NavEditor key="h" menu="header" init={header} /> : <NavEditor key="f" menu="footer" init={footer} />}
    </div>
  );
}
