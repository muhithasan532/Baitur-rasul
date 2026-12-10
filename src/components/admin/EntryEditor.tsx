"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Trash2 } from "lucide-react";
import { deleteEntry, saveEntry } from "@/app/admin/actions";
import { useI18n } from "@/components/I18nProvider";
import { DatePicker } from "@/components/DatePicker";
import { LOCALES, LOCALE_META, type Locale, type TranslationStatus } from "@/i18n/config";
import { Card, Field, area, btn, btnDanger, btnGhost, inp } from "./ui";
import { LangTabs, MediaPicker, Msg, StatusSelect, useRun } from "./bits";

type Parts = { date: string; time: string };
export type EntryTr = { title: string; summary: string; body: string; location: string; seoTitle: string; seoDescription: string; status: TranslationStatus };
export type EntryForm = {
  id?: number;
  type: "program" | "news" | "notice" | "event";
  slug: string;
  imageUrl: string;
  featured: boolean;
  isActive: boolean;
  sortOrder: number;
  publishedAt: Parts;
  startsAt: Parts;
  endsAt: Parts;
  translations: Record<Locale, EntryTr>;
};

const routeOf = { program: "programs", news: "news", notice: "notices", event: "events" } as const;

export function EntryEditor({ initial, timezone }: { initial: EntryForm; timezone: string }) {
  const router = useRouter();
  const { dict, locale: adminLocale, dateSettings } = useI18n();
  const [f, setF] = useState(initial);
  const [lang, setLang] = useState<Locale>("bn");
  const { pending, msg, run } = useRun();
  const t = f.translations[lang];
  const ref = f.translations.bn;
  const isEvent = f.type === "event";

  const setTr = (patch: Partial<EntryTr>) =>
    setF((p) => {
      const cur = p.translations[lang];
      const status = cur.status === "not_translated" && patch.status === undefined ? "draft" : (patch.status ?? cur.status);
      return { ...p, translations: { ...p.translations, [lang]: { ...cur, ...patch, status } } };
    });

  const dateLabels = { day: adminLocale === "bn" ? "দিন" : adminLocale === "ar" ? "اليوم" : "Day", month: adminLocale === "bn" ? "মাস" : adminLocale === "ar" ? "الشهر" : "Month", year: adminLocale === "bn" ? "বছর" : adminLocale === "ar" ? "السنة" : "Year" };
  const dt = (label: string, k: "publishedAt" | "startsAt" | "endsAt") => (
    <Field label={label}>
      <div className="flex flex-wrap items-start gap-2">
        <div className="min-w-64 flex-1">
          <DatePicker value={f[k].date} onChange={(d) => setF({ ...f, [k]: { ...f[k], date: d } })} locale={adminLocale} settings={dateSettings} minYear={2000} maxYear={new Date().getFullYear() + 10} labels={dateLabels} />
        </div>
        <input type="time" value={f[k].time} onChange={(e) => setF({ ...f, [k]: { ...f[k], time: e.target.value } })} className={`${inp} w-32`} dir="ltr" aria-label="Time" />
      </div>
    </Field>
  );

  const reference = (v: string) =>
    lang !== "bn" && v ? (
      <span className="mb-1 block rounded-md bg-surface-2 px-2 py-1 text-xs text-muted" lang="bn">
        <b>বাংলা:</b> {v.length > 160 ? `${v.slice(0, 160)}…` : v}
      </span>
    ) : null;

  const save = () =>
    run(
      () =>
        saveEntry({
          id: f.id,
          type: f.type,
          slug: f.slug,
          imageUrl: f.imageUrl,
          featured: f.featured,
          isActive: f.isActive,
          sortOrder: f.sortOrder,
          publishedAt: f.publishedAt,
          startsAt: isEvent ? f.startsAt : undefined,
          endsAt: isEvent ? f.endsAt : undefined,
          translations: f.translations,
        }),
      dict.admin.saved,
      (r) => {
        if (!f.id && r.id) router.replace(`/admin/content/${f.type}/${r.id}`);
        else router.refresh();
      },
    );

  const status: Partial<Record<Locale, string>> = Object.fromEntries(LOCALES.map((l) => [l, f.translations[l].status]));

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div className="space-y-4">
        <Card>
          <LangTabs active={lang} onChange={setLang} status={status} />
          <div className="space-y-4 pt-5" dir={LOCALE_META[lang].dir} lang={lang}>
            <div className="flex flex-wrap items-center justify-between gap-3" dir="ltr">
              <StatusSelect value={t.status} onChange={(s) => setTr({ status: s })} />
              <p className="text-xs text-muted">Only “Published” translations appear on the website. Others fall back to another language.</p>
            </div>
            <Field label={`${dict.admin.title} *`}>
              {reference(ref.title)}
              <input className={inp} value={t.title} onChange={(e) => setTr({ title: e.target.value })} />
            </Field>
            <Field label="Summary">
              {reference(ref.summary)}
              <textarea rows={2} className={area} value={t.summary} onChange={(e) => setTr({ summary: e.target.value })} />
            </Field>
            {isEvent && (
              <Field label="Location">
                {reference(ref.location)}
                <input className={inp} value={t.location} onChange={(e) => setTr({ location: e.target.value })} />
              </Field>
            )}
            <Field label="Content" hint={"Format: ## Heading, ### Subheading, - list item, **bold**, [link](https://…), | table | rows |"}>
              {lang !== "bn" && ref.body && (
                <details className="mb-1 rounded-md bg-surface-2 px-2 py-1 text-xs text-muted" dir="ltr">
                  <summary className="cursor-pointer font-semibold">Compare with বাংলা</summary>
                  <pre lang="bn" className="mt-1 max-h-48 overflow-auto whitespace-pre-wrap font-sans">{ref.body}</pre>
                </details>
              )}
              <textarea rows={14} className={`${area} font-mono leading-relaxed`} value={t.body} onChange={(e) => setTr({ body: e.target.value })} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="SEO title"><input className={inp} value={t.seoTitle} onChange={(e) => setTr({ seoTitle: e.target.value })} /></Field>
              <Field label="SEO description"><input className={inp} value={t.seoDescription} onChange={(e) => setTr({ seoDescription: e.target.value })} /></Field>
            </div>
          </div>
        </Card>
      </div>
      <div className="space-y-4">
        <Card title="Publishing">
          <div className="space-y-4">
            <Msg msg={msg} />
            <div className="flex flex-wrap gap-2">
              <button className={btn} disabled={pending} onClick={save}>{dict.admin.save}</button>
              {f.id && (
                <a className={btnGhost} target="_blank" rel="noopener noreferrer" href={`/${lang}/${routeOf[f.type]}/${f.slug}`}>
                  <ExternalLink className="size-4" /> {dict.admin.preview} ({LOCALE_META[lang].name})
                </a>
              )}
            </div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} className="size-4 accent-[var(--brand)]" /> {dict.admin.active}</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.featured} onChange={(e) => setF({ ...f, featured: e.target.checked })} className="size-4 accent-[var(--brand)]" /> {dict.admin.featured}</label>
            {dt("Publish date & time", "publishedAt")}
            {isEvent && dt("Event starts", "startsAt")}
            {isEvent && dt("Event ends", "endsAt")}
            <p className="text-xs text-muted">Times are entered in <b dir="ltr">{timezone}</b> and stored in UTC.</p>
            <Field label={dict.admin.slug} hint="Leave empty to generate from the title."><input dir="ltr" className={inp} value={f.slug} onChange={(e) => setF({ ...f, slug: e.target.value })} /></Field>
            {f.type === "program" && (
              <Field label="Sort order"><input type="number" dir="ltr" className={inp} value={f.sortOrder} onChange={(e) => setF({ ...f, sortOrder: Number(e.target.value) || 0 })} /></Field>
            )}
          </div>
        </Card>
        <Card title={dict.admin.image}>
          <MediaPicker value={f.imageUrl} onChange={(u) => setF({ ...f, imageUrl: u })} />
        </Card>
        {f.id && (
          <button
            className={`${btnDanger} w-full`}
            disabled={pending}
            onClick={() => {
              if (confirm(dict.admin.confirmDelete)) run(() => deleteEntry(f.id!), "Deleted", () => router.replace(`/admin/content/${f.type}`));
            }}
          >
            <Trash2 className="size-4" /> {dict.admin.delete}
          </button>
        )}
      </div>
    </div>
  );
}
