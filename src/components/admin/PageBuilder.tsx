"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ExternalLink, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import { createPage, deletePage, savePage } from "@/app/admin/actions";
import { useI18n } from "@/components/I18nProvider";
import { LOCALES, LOCALE_META, type Locale, type TranslationStatus } from "@/i18n/config";
import { SECTION_TYPES, type FieldDef, type SectionData } from "@/lib/sections";
import { Card, Field, area, btn, btnDanger, btnGhost, btnSm, inp } from "./ui";
import { LangTabs, MediaPicker, Msg, StatusSelect, useRun } from "./bits";
import { cn } from "@/lib/utils";

type Meta = { title: string; description: string; seoTitle: string; seoDescription: string; status: TranslationStatus };
export type PageForm = { id: number; slug: string; status: "draft" | "published"; translations: Record<Locale, Meta>; sections: SectionData[] };
type S = SectionData & { _k: number };

const str = (v: unknown) => (typeof v === "string" ? v : "");

function FieldEditor({ def, value, onChange, refValue, lang }: { def: FieldDef; value: unknown; onChange: (v: unknown) => void; refValue: unknown; lang: Locale }) {
  const showRef = lang !== "bn" && typeof refValue === "string" && refValue;
  const ref = showRef ? (
    <span className="mb-1 block rounded-md bg-surface-2 px-2 py-1 text-xs text-muted" lang="bn" dir="ltr">
      <b>বাংলা:</b> {String(refValue).slice(0, 140)}
      {String(refValue).length > 140 ? "…" : ""}
    </span>
  ) : null;

  if (def.kind === "items") {
    const arr = (Array.isArray(value) ? value : []) as Record<string, unknown>[];
    const refArr = (Array.isArray(refValue) ? refValue : []) as Record<string, unknown>[];
    const set = (next: Record<string, unknown>[]) => onChange(next);
    const move = (i: number, d: number) => {
      const n = [...arr];
      const j = i + d;
      if (j < 0 || j >= n.length) return;
      [n[i], n[j]] = [n[j], n[i]];
      set(n);
    };
    return (
      <div className="space-y-2">
        <span className="block text-xs font-semibold text-muted">{def.label}</span>
        {arr.map((it, i) => (
          <div key={i} className="space-y-2 rounded-xl border border-line bg-bg p-3">
            {(def.items ?? []).map((sf) => (
              <FieldEditor key={sf.key} def={sf} value={it[sf.key]} refValue={refArr[i]?.[sf.key]} lang={lang} onChange={(v) => set(arr.map((x, j) => (j === i ? { ...x, [sf.key]: v } : x)))} />
            ))}
            <div className="flex gap-1">
              <button type="button" className={`${btnGhost} ${btnSm}`} onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp className="size-3.5" /></button>
              <button type="button" className={`${btnGhost} ${btnSm}`} onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown className="size-3.5" /></button>
              <button type="button" className={`${btnDanger} ${btnSm}`} onClick={() => set(arr.filter((_, j) => j !== i))} aria-label="Remove"><Trash2 className="size-3.5" /></button>
            </div>
          </div>
        ))}
        <button type="button" className={`${btnGhost} ${btnSm}`} onClick={() => set([...arr, {}])}><Plus className="size-3.5" /> Add</button>
      </div>
    );
  }
  return (
    <Field label={def.label} hint={def.kind === "richtext" ? "## Heading · ### Subheading · - list · **bold** · [link](url) · | table | rows |" : undefined}>
      {ref}
      {def.kind === "text" ? (
        <input className={inp} value={str(value)} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <textarea rows={def.kind === "richtext" ? 10 : 3} className={cn(area, def.kind === "richtext" && "font-mono leading-relaxed")} value={str(value)} onChange={(e) => onChange(e.target.value)} />
      )}
    </Field>
  );
}

export function PageBuilder({ initial }: { initial: PageForm }) {
  const router = useRouter();
  const { dict } = useI18n();
  const [page, setPage] = useState({ slug: initial.slug, status: initial.status, translations: initial.translations });
  const kRef = useRef(0);
  const [sections, setSections] = useState<S[]>(() => initial.sections.map((s) => ({ ...s, _k: ++kRef.current })));
  const [lang, setLang] = useState<Locale>("bn");
  const [addType, setAddType] = useState("richtext");
  const [openKey, setOpenKey] = useState<number | null>(sections[0]?._k ?? null);
  const { pending, msg, run } = useRun();
  const meta = page.translations[lang];
  const isHome = initial.slug === "home";

  const bump = (l: Locale) =>
    setPage((p) => (p.translations[l].status === "not_translated" ? { ...p, translations: { ...p.translations, [l]: { ...p.translations[l], status: "draft" } } } : p));
  const setMeta = (patch: Partial<Meta>) => {
    setPage((p) => {
      const cur = p.translations[lang];
      const status = patch.status ?? (cur.status === "not_translated" ? "draft" : cur.status);
      return { ...p, translations: { ...p.translations, [lang]: { ...cur, ...patch, status } } };
    });
  };
  const upd = (k: number, fn: (s: S) => S) => setSections((arr) => arr.map((s) => (s._k === k ? fn(s) : s)));
  const move = (i: number, d: number) =>
    setSections((arr) => {
      const n = [...arr];
      const j = i + d;
      if (j < 0 || j >= n.length) return arr;
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });

  const add = () => {
    const k = ++kRef.current;
    const def = SECTION_TYPES[addType];
    const config = Object.fromEntries(def.config.filter((c) => c.default !== undefined).map((c) => [c.key, c.default]));
    setSections((a) => [...a, { _k: k, type: addType, enabled: true, config, content: { bn: {}, en: {}, ar: {} } }]);
    setOpenKey(k);
  };

  const status: Partial<Record<Locale, string>> = Object.fromEntries(LOCALES.map((l) => [l, page.translations[l].status]));

  const save = (publish?: boolean) =>
    run(
      () =>
        savePage({
          id: initial.id,
          slug: page.slug,
          status: publish === undefined ? page.status : publish ? "published" : "draft",
          translations: page.translations,
          sections: sections.map(({ _k, ...s }) => { void _k; return s; }),
        }),
      dict.admin.saved,
      () => {
        if (publish !== undefined) setPage((p) => ({ ...p, status: publish ? "published" : "draft" }));
        router.refresh();
      },
    );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div className="space-y-4">
        <Card>
          <LangTabs active={lang} onChange={setLang} status={status} />
          <div className="space-y-4 pt-5" dir={LOCALE_META[lang].dir} lang={lang}>
            <div className="flex flex-wrap items-center justify-between gap-3" dir="ltr">
              <StatusSelect value={meta.status} onChange={(s) => setMeta({ status: s })} />
              <a className="inline-flex items-center gap-1 text-sm font-semibold text-brand" target="_blank" rel="noopener noreferrer" href={`/${lang}${isHome ? "" : `/${page.slug}`}`}>
                <ExternalLink className="size-4" /> {dict.admin.preview} ({LOCALE_META[lang].name}{LOCALE_META[lang].dir === "rtl" ? " · RTL" : ""})
              </a>
            </div>
            <Field label={`${dict.admin.title} *`}>
              {lang !== "bn" && page.translations.bn.title && <span className="mb-1 block rounded-md bg-surface-2 px-2 py-1 text-xs text-muted" dir="ltr" lang="bn"><b>বাংলা:</b> {page.translations.bn.title}</span>}
              <input className={inp} value={meta.title} onChange={(e) => setMeta({ title: e.target.value })} />
            </Field>
            <Field label="Description"><textarea rows={2} className={area} value={meta.description} onChange={(e) => setMeta({ description: e.target.value })} /></Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="SEO title"><input className={inp} value={meta.seoTitle} onChange={(e) => setMeta({ seoTitle: e.target.value })} /></Field>
              <Field label="SEO description"><input className={inp} value={meta.seoDescription} onChange={(e) => setMeta({ seoDescription: e.target.value })} /></Field>
            </div>
          </div>
        </Card>

        <h2 className="pt-2 text-lg font-bold">Sections</h2>
        {sections.length === 0 && <p className="text-sm text-muted">No sections yet. Add one below.</p>}
        {sections.map((s, i) => {
          const def = SECTION_TYPES[s.type];
          if (!def) return null;
          const open = openKey === s._k;
          const content = s.content[lang] ?? {};
          const refContent = s.content.bn ?? {};
          return (
            <section key={s._k} className={cn("rounded-2xl border bg-surface", s.enabled ? "border-line" : "border-dashed border-line opacity-70")}>
              <div className="flex flex-wrap items-center gap-2 p-3">
                <button type="button" className="flex min-w-0 flex-1 items-center gap-2 text-start" onClick={() => setOpenKey(open ? null : s._k)} aria-expanded={open}>
                  <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-brand/10 text-xs font-bold text-brand"><bdi>{i + 1}</bdi></span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{def.label}</span>
                    <span className="block truncate text-xs text-muted">{str(content.heading) || str(refContent.heading) || def.description}</span>
                  </span>
                </button>
                <button type="button" className={`${btnGhost} ${btnSm}`} onClick={() => move(i, -1)} aria-label={dict.admin.moveUp}><ArrowUp className="size-3.5" /></button>
                <button type="button" className={`${btnGhost} ${btnSm}`} onClick={() => move(i, 1)} aria-label={dict.admin.moveDown}><ArrowDown className="size-3.5" /></button>
                <button type="button" className={`${btnGhost} ${btnSm}`} onClick={() => upd(s._k, (x) => ({ ...x, enabled: !x.enabled }))} aria-pressed={s.enabled} aria-label={dict.admin.enabled} title={dict.admin.enabled}>
                  {s.enabled ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                </button>
                <button type="button" className={`${btnDanger} ${btnSm}`} onClick={() => confirm(dict.admin.confirmDelete) && setSections((a) => a.filter((x) => x._k !== s._k))} aria-label={dict.admin.remove}><Trash2 className="size-3.5" /></button>
              </div>
              {open && (
                <div className="space-y-4 border-t border-line p-4">
                  {def.config.length > 0 && (
                    <div className="grid gap-4 rounded-xl bg-surface-2 p-3 sm:grid-cols-2">
                      {def.config.map((c) =>
                        c.kind === "image" ? (
                          <div key={c.key} className="sm:col-span-2"><MediaPicker label={`${c.label} (all languages)`} value={str(s.config[c.key])} onChange={(v) => upd(s._k, (x) => ({ ...x, config: { ...x.config, [c.key]: v } }))} /></div>
                        ) : c.kind === "number" ? (
                          <Field key={c.key} label={c.label}><input type="number" min={1} max={60} dir="ltr" className={inp} value={Number(s.config[c.key] ?? c.default ?? 6)} onChange={(e) => upd(s._k, (x) => ({ ...x, config: { ...x.config, [c.key]: Number(e.target.value) } }))} /></Field>
                        ) : (
                          <Field key={c.key} label={c.label}>
                            <select className={inp} value={str(s.config[c.key] ?? c.default)} onChange={(e) => upd(s._k, (x) => ({ ...x, config: { ...x.config, [c.key]: e.target.value } }))}>
                              {c.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                            </select>
                          </Field>
                        ),
                      )}
                    </div>
                  )}
                  <div className="space-y-4" dir={LOCALE_META[lang].dir} lang={lang}>
                    <p className="text-xs font-semibold text-brand" dir="ltr">Content — {LOCALE_META[lang].name}</p>
                    {def.fields.map((fd) => (
                      <FieldEditor
                        key={fd.key}
                        def={fd}
                        lang={lang}
                        value={content[fd.key]}
                        refValue={refContent[fd.key]}
                        onChange={(v) => {
                          bump(lang);
                          upd(s._k, (x) => ({ ...x, content: { ...x.content, [lang]: { ...(x.content[lang] ?? {}), [fd.key]: v } } }));
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </section>
          );
        })}
        <Card>
          <div className="flex flex-wrap items-center gap-2">
            <select className={`${inp} w-auto`} value={addType} onChange={(e) => setAddType(e.target.value)} aria-label="Section type">
              {Object.entries(SECTION_TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <button type="button" className={btnGhost} onClick={add}><Plus className="size-4" /> {dict.admin.add}</button>
            <span className="text-xs text-muted">{SECTION_TYPES[addType].description}</span>
          </div>
        </Card>
      </div>

      <div className="space-y-4 lg:sticky lg:top-20 lg:h-fit">
        <Card title="Page">
          <div className="space-y-4">
            <Msg msg={msg} />
            <Field label={dict.admin.slug}><input dir="ltr" className={inp} value={page.slug} disabled={isHome} onChange={(e) => setPage({ ...page, slug: e.target.value })} /></Field>
            <p className="text-sm">{dict.admin.status}: <b>{page.status === "published" ? dict.admin.tr.published : dict.admin.tr.draft}</b></p>
            <div className="flex flex-wrap gap-2">
              <button className={btn} disabled={pending} onClick={() => save()}>{dict.admin.save}</button>
              {page.status === "draft" ? (
                <button className={btnGhost} disabled={pending} onClick={() => save(true)}>{dict.admin.publish}</button>
              ) : (
                <button className={btnGhost} disabled={pending || isHome} onClick={() => save(false)}>Unpublish</button>
              )}
            </div>
            <p className="text-xs text-muted">A page is visible in a language only when the page is published and that language’s status is “Published”.</p>
            {!isHome && (
              <button className={`${btnDanger} w-full`} disabled={pending} onClick={() => confirm(dict.admin.confirmDelete) && run(() => deletePage(initial.id), "Deleted", () => router.replace("/admin/pages"))}>
                <Trash2 className="size-4" /> {dict.admin.delete}
              </button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function NewPageForm() {
  const router = useRouter();
  const { pending, msg, run } = useRun();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  return (
    <Card title="New page">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Title (বাংলা)" className="min-w-56 flex-1"><input className={inp} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label="Slug (latin letters recommended)" className="min-w-48 flex-1"><input dir="ltr" className={inp} value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="e.g. facilities" /></Field>
        <button className={btn} disabled={pending} onClick={() => run(() => createPage(title, slug), "Created", (r) => router.push(`/admin/pages/${r.id}`))}><Plus className="size-4" /> Create</button>
      </div>
      <div className="mt-3"><Msg msg={msg} /></div>
    </Card>
  );
}
