/** Admin-side read models (dashboard, translation matrix, media usage). */
import { cookies } from "next/headers";
import { count, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  applications,
  auditLogs,
  entries,
  entryTranslations,
  galleryImages,
  documents,
  media,
  pages,
  pageTranslations,
  pageSections,
  siteSettings,
} from "@/db/schema";
import { ADMIN_LOCALE_COOKIE, LOCALES, isLocale, type Locale } from "@/i18n/config";

export async function getAdminLocale(): Promise<Locale> {
  const v = (await cookies()).get(ADMIN_LOCALE_COOKIE)?.value;
  return isLocale(v) ? v : "en";
}

export async function getDashboard() {
  const [{ pagesPub }] = await db.select({ pagesPub: count() }).from(pages).where(eq(pages.status, "published"));
  const [{ pagesDraft }] = await db.select({ pagesDraft: count() }).from(pages).where(eq(pages.status, "draft"));
  const entryCounts = await db.select({ type: entries.type, n: count() }).from(entries).groupBy(entries.type);
  const [{ totalPages }] = await db.select({ totalPages: count() }).from(pages);
  const [{ totalEntries }] = await db.select({ totalEntries: count() }).from(entries);
  const pageTr = await db
    .select({ locale: pageTranslations.locale, n: count() })
    .from(pageTranslations)
    .where(eq(pageTranslations.status, "published"))
    .groupBy(pageTranslations.locale);
  const entryTr = await db
    .select({ locale: entryTranslations.locale, n: count() })
    .from(entryTranslations)
    .where(eq(entryTranslations.status, "published"))
    .groupBy(entryTranslations.locale);
  const total = totalPages + totalEntries;
  const completion = LOCALES.map((l) => {
    const done = (pageTr.find((r) => r.locale === l)?.n ?? 0) + (entryTr.find((r) => r.locale === l)?.n ?? 0);
    return { locale: l, done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  });
  const recentApps = await db.select().from(applications).orderBy(desc(applications.createdAt)).limit(6);
  const activity = await db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(8);
  return {
    pagesPub,
    pagesDraft,
    entryCounts: Object.fromEntries(entryCounts.map((e) => [e.type, e.n])) as Record<string, number>,
    completion,
    recentApps,
    activity,
  };
}

/** Matrix of every translatable item and the status per language. */
export async function getTranslationMatrix() {
  const pageRows = await db.select().from(pages).orderBy(pages.slug);
  const pageTr = await db.select().from(pageTranslations);
  const entryRows = await db.select().from(entries).orderBy(desc(entries.updatedAt));
  const entryTr = await db.select().from(entryTranslations);
  type Row = { kind: "page" | "entry"; id: number; type: string; label: string; href: string; status: Record<Locale, string> };
  const out: Row[] = [];
  for (const p of pageRows) {
    const mine = pageTr.filter((t) => t.pageId === p.id);
    out.push({
      kind: "page",
      id: p.id,
      type: "page",
      label: mine.find((t) => t.locale === "bn")?.title || mine[0]?.title || p.slug,
      href: `/admin/pages/${p.id}`,
      status: Object.fromEntries(LOCALES.map((l) => [l, mine.find((t) => t.locale === l)?.status ?? "not_translated"])) as Record<Locale, string>,
    });
  }
  for (const e of entryRows) {
    const mine = entryTr.filter((t) => t.entryId === e.id);
    out.push({
      kind: "entry",
      id: e.id,
      type: e.type,
      label: mine.find((t) => t.locale === "bn")?.title || mine[0]?.title || e.slug,
      href: `/admin/content/${e.type}/${e.id}`,
      status: Object.fromEntries(LOCALES.map((l) => [l, mine.find((t) => t.locale === l)?.status ?? "not_translated"])) as Record<Locale, string>,
    });
  }
  return out;
}

/** Where is this media URL referenced? Used to block unsafe deletion. */
export async function findMediaUsage(url: string): Promise<string[]> {
  const like = `%${url.replace(/[%_\\]/g, "\\$&")}%`;
  const found: string[] = [];
  const e = await db.select({ id: entries.id, type: entries.type }).from(entries).where(sql`${entries.imageUrl} = ${url}`);
  e.forEach((r) => found.push(`${r.type} #${r.id}`));
  const g = await db.select({ id: galleryImages.id }).from(galleryImages).where(sql`${galleryImages.url} = ${url}`);
  g.forEach((r) => found.push(`gallery image #${r.id}`));
  const d = await db.select({ id: documents.id }).from(documents).where(sql`${documents.url} = ${url}`);
  d.forEach((r) => found.push(`document #${r.id}`));
  const s = await db.select({ id: pageSections.id, pageId: pageSections.pageId }).from(pageSections).where(sql`${pageSections.config}::text ilike ${like}`);
  s.forEach((r) => found.push(`page #${r.pageId} section`));
  const st = await db.select({ key: siteSettings.key }).from(siteSettings).where(sql`${siteSettings.value}::text ilike ${like}`);
  st.forEach((r) => found.push(`settings: ${r.key}`));
  return found;
}

export async function mediaCount() {
  const [{ n }] = await db.select({ n: count() }).from(media);
  return n;
}
