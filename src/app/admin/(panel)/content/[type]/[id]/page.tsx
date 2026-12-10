import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { entries, entryTranslations } from "@/db/schema";
import { requireUser } from "@/server/auth";
import { getAdminLocale } from "@/server/admin";
import { getSettings } from "@/server/settings";
import { getDict } from "@/i18n/dictionaries";
import { LOCALES } from "@/i18n/config";
import { utcToZonedParts } from "@/lib/datetime";
import { PageTitle } from "@/components/admin/ui";
import { EntryEditor, type EntryForm, type EntryTr } from "@/components/admin/EntryEditor";

const TYPES = ["news", "notice", "event", "program"] as const;
type T = (typeof TYPES)[number];

export default async function EditEntry({ params }: { params: Promise<{ type: string; id: string }> }) {
  await requireUser("content.manage");
  const { type, id } = await params;
  if (!(TYPES as readonly string[]).includes(type)) notFound();
  const [settings, locale] = await Promise.all([getSettings(), getAdminLocale()]);
  const tz = settings.datetime.timezone;
  const a = getDict(locale).admin;
  const empty: EntryTr = { title: "", summary: "", body: "", location: "", seoTitle: "", seoDescription: "", status: "not_translated" };
  let initial: EntryForm;
  if (id === "new") {
    const now = utcToZonedParts(new Date(), tz);
    initial = {
      type: type as T,
      slug: "",
      imageUrl: "",
      featured: false,
      isActive: true,
      sortOrder: 0,
      publishedAt: now,
      startsAt: { date: "", time: "10:00" },
      endsAt: { date: "", time: "" },
      translations: { bn: { ...empty }, en: { ...empty }, ar: { ...empty } },
    };
  } else {
    const eid = Number(id);
    if (!Number.isInteger(eid)) notFound();
    const [e] = await db.select().from(entries).where(eq(entries.id, eid)).limit(1);
    if (!e || e.type !== type) notFound();
    const trs = await db.select().from(entryTranslations).where(eq(entryTranslations.entryId, eid));
    initial = {
      id: e.id,
      type: e.type as T,
      slug: e.slug,
      imageUrl: e.imageUrl ?? "",
      featured: e.featured,
      isActive: e.isActive,
      sortOrder: e.sortOrder,
      publishedAt: utcToZonedParts(e.publishedAt, tz),
      startsAt: utcToZonedParts(e.startsAt, tz),
      endsAt: utcToZonedParts(e.endsAt, tz),
      translations: Object.fromEntries(
        LOCALES.map((l) => {
          const t = trs.find((x) => x.locale === l);
          return [l, t ? { title: t.title, summary: t.summary, body: t.body, location: t.location, seoTitle: t.seoTitle, seoDescription: t.seoDescription, status: t.status } : { ...empty }];
        }),
      ) as EntryForm["translations"],
    };
  }
  const label = { news: a.news, notice: a.notices, event: a.events, program: a.programs }[type as T];
  return (
    <>
      <PageTitle title={`${label} — ${id === "new" ? a.create : a.edit}`} />
      <EntryEditor initial={initial} timezone={tz} />
    </>
  );
}
