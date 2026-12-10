/**
 * Public content repository/service: reads CMS content and resolves translations with the
 * documented fallback strategy (requested locale → default → others, published translations only).
 */
import { and, asc, desc, eq, exists, ilike, inArray, lte, or, sql, gte } from "drizzle-orm";
import { db } from "@/db";
import {
  entries,
  entryTranslations,
  pages,
  pageTranslations,
  pageSections,
  sectionTranslations,
  navItems,
  galleryCategories,
  galleryImages,
  documents,
  type LocalizedText,
} from "@/db/schema";
import { LOCALES, fallbackChain, pickByLocale, t3, type Locale } from "@/i18n/config";
import { ensureBootstrap } from "./bootstrap";

export type EntryType = "program" | "news" | "notice" | "event";
export const ENTRY_TYPES: EntryType[] = ["program", "news", "notice", "event"];
/** URL segment ↔ entry type */
export const ENTRY_ROUTES: Record<string, EntryType> = {
  programs: "program",
  news: "news",
  notices: "notice",
  events: "event",
};
export const ENTRY_ROUTE_BY_TYPE: Record<EntryType, string> = {
  program: "programs",
  news: "news",
  notice: "notices",
  event: "events",
};

/* ------------------------------ navigation ------------------------------ */

export type NavNode = { id: number; label: string; href: string; children: NavNode[] };

export async function getNav(menu: "header" | "footer", locale: Locale): Promise<NavNode[]> {
  await ensureBootstrap();
  const rows = await db
    .select()
    .from(navItems)
    .where(and(eq(navItems.menu, menu), eq(navItems.visible, true)))
    .orderBy(asc(navItems.sortOrder), asc(navItems.id));
  const nodes = new Map<number, NavNode>(
    rows.map((r) => [r.id, { id: r.id, label: t3(r.label, locale), href: r.href, children: [] }]),
  );
  const roots: NavNode[] = [];
  for (const r of rows) {
    const n = nodes.get(r.id)!;
    if (r.parentId && nodes.has(r.parentId)) nodes.get(r.parentId)!.children.push(n);
    else roots.push(n);
  }
  return roots;
}

/* -------------------------------- pages -------------------------------- */

export type PublicSection = { id: number; type: string; config: Record<string, unknown>; content: Record<string, unknown> };
export type PublicPage = {
  id: number;
  slug: string;
  title: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  locale: Locale;
  isFallback: boolean;
  availableLocales: Locale[];
  sections: PublicSection[];
};

function hasContent(c: Record<string, unknown> | undefined) {
  return !!c && Object.values(c).some((v) => (typeof v === "string" ? v.trim() !== "" : Array.isArray(v) ? v.length > 0 : !!v));
}

export async function getPublicPage(slug: string, locale: Locale): Promise<PublicPage | null> {
  await ensureBootstrap();
  const [page] = await db.select().from(pages).where(and(eq(pages.slug, slug), eq(pages.status, "published"))).limit(1);
  if (!page) return null;
  const trs = await db.select().from(pageTranslations).where(eq(pageTranslations.pageId, page.id));
  const published = trs.filter((t) => t.status === "published" && t.title.trim() !== "");
  const map: Partial<Record<Locale, (typeof trs)[number]>> = {};
  for (const t of published) map[t.locale as Locale] = t;
  const picked = pickByLocale(map, locale, () => true);
  if (!picked) return null;
  const secs = await db
    .select()
    .from(pageSections)
    .where(and(eq(pageSections.pageId, page.id), eq(pageSections.enabled, true)))
    .orderBy(asc(pageSections.sortOrder), asc(pageSections.id));
  const secTr = secs.length
    ? await db.select().from(sectionTranslations).where(inArray(sectionTranslations.sectionId, secs.map((s) => s.id)))
    : [];
  const chain = fallbackChain(picked.locale);
  const sections: PublicSection[] = secs.map((s) => {
    const byLocale = secTr.filter((t) => t.sectionId === s.id);
    let content: Record<string, unknown> = {};
    for (const l of chain) {
      const c = byLocale.find((t) => t.locale === l)?.content;
      if (hasContent(c)) {
        content = c!;
        break;
      }
    }
    return { id: s.id, type: s.type, config: s.config, content };
  });
  const t = picked.value;
  return {
    id: page.id,
    slug: page.slug,
    title: t.title,
    description: t.description,
    seoTitle: t.seoTitle,
    seoDescription: t.seoDescription,
    locale: picked.locale,
    isFallback: picked.isFallback,
    availableLocales: published.map((x) => x.locale as Locale),
    sections,
  };
}

/* -------------------------------- entries -------------------------------- */

export type PublicEntry = {
  id: number;
  type: EntryType;
  slug: string;
  imageUrl: string | null;
  featured: boolean;
  publishedAt: Date;
  startsAt: Date | null;
  endsAt: Date | null;
  title: string;
  summary: string;
  body: string;
  location: string;
  seoTitle: string;
  seoDescription: string;
  locale: Locale;
  isFallback: boolean;
  availableLocales: Locale[];
};

type EntryRow = typeof entries.$inferSelect;
type EntryTrRow = typeof entryTranslations.$inferSelect;

function resolveEntries(rows: EntryRow[], trs: EntryTrRow[], locale: Locale): PublicEntry[] {
  const out: PublicEntry[] = [];
  for (const e of rows) {
    const mine = trs.filter((t) => t.entryId === e.id && t.status === "published" && t.title.trim() !== "");
    const map: Partial<Record<Locale, EntryTrRow>> = {};
    for (const t of mine) map[t.locale as Locale] = t;
    const picked = pickByLocale(map, locale, () => true);
    if (!picked) continue;
    const t = picked.value;
    out.push({
      id: e.id,
      type: e.type as EntryType,
      slug: e.slug,
      imageUrl: e.imageUrl,
      featured: e.featured,
      publishedAt: e.publishedAt,
      startsAt: e.startsAt,
      endsAt: e.endsAt,
      title: t.title,
      summary: t.summary,
      body: t.body,
      location: t.location,
      seoTitle: t.seoTitle,
      seoDescription: t.seoDescription,
      locale: picked.locale,
      isFallback: picked.isFallback,
      availableLocales: mine.map((x) => x.locale as Locale),
    });
  }
  return out;
}

const hasPublished = () =>
  exists(
    db
      .select({ x: sql`1` })
      .from(entryTranslations)
      .where(and(eq(entryTranslations.entryId, entries.id), eq(entryTranslations.status, "published"))),
  );

export async function listEntries(
  type: EntryType,
  locale: Locale,
  opts: { limit?: number; offset?: number; when?: "upcoming" | "past" } = {},
): Promise<{ items: PublicEntry[]; total: number }> {
  await ensureBootstrap();
  const now = new Date();
  const conds = [eq(entries.type, type), eq(entries.isActive, true), lte(entries.publishedAt, now), hasPublished()];
  if (type === "event" && opts.when) {
    const end = sql`coalesce(${entries.endsAt}, ${entries.startsAt}, ${entries.publishedAt})`;
    conds.push(opts.when === "upcoming" ? gte(end, now) : sql`${end} < ${now}`);
  }
  const where = and(...conds);
  const order =
    type === "program"
      ? [asc(entries.sortOrder), asc(entries.id)]
      : type === "event" && opts.when === "upcoming"
        ? [asc(entries.startsAt)]
        : [desc(entries.featured), desc(entries.publishedAt)];
  const totalRow = await db.select({ n: sql<number>`count(*)::int` }).from(entries).where(where);
  let q = db.select().from(entries).where(where).orderBy(...order).$dynamic();
  if (opts.limit) q = q.limit(opts.limit);
  if (opts.offset) q = q.offset(opts.offset);
  const rows = await q;
  const trs = rows.length
    ? await db.select().from(entryTranslations).where(inArray(entryTranslations.entryId, rows.map((r) => r.id)))
    : [];
  return { items: resolveEntries(rows, trs, locale), total: totalRow[0]?.n ?? 0 };
}

export async function getEntry(type: EntryType, slug: string, locale: Locale): Promise<PublicEntry | null> {
  await ensureBootstrap();
  const [row] = await db
    .select()
    .from(entries)
    .where(and(eq(entries.type, type), eq(entries.slug, slug), eq(entries.isActive, true), lte(entries.publishedAt, new Date())))
    .limit(1);
  if (!row) return null;
  const trs = await db.select().from(entryTranslations).where(eq(entryTranslations.entryId, row.id));
  return resolveEntries([row], trs, locale)[0] ?? null;
}

/* --------------------------- gallery & documents --------------------------- */

export type PublicGallery = {
  categories: { id: number; slug: string; title: string }[];
  images: { id: number; url: string; alt: string; caption: string; categoryId: number | null; isDemo: boolean }[];
};

export async function getGallery(locale: Locale, limit?: number): Promise<PublicGallery> {
  await ensureBootstrap();
  const cats = await db.select().from(galleryCategories).orderBy(asc(galleryCategories.sortOrder));
  let q = db.select().from(galleryImages).orderBy(asc(galleryImages.sortOrder), asc(galleryImages.id)).$dynamic();
  if (limit) q = q.limit(limit);
  const imgs = await q;
  return {
    categories: cats.map((c) => ({ id: c.id, slug: c.slug, title: t3(c.title, locale) })),
    images: imgs.map((i) => ({
      id: i.id,
      url: i.url,
      alt: t3(i.alt, locale),
      caption: t3(i.caption, locale),
      categoryId: i.categoryId,
      isDemo: i.isDemo,
    })),
  };
}

export async function getDocuments(locale: Locale, limit = 100) {
  await ensureBootstrap();
  const rows = await db
    .select()
    .from(documents)
    .where(eq(documents.isActive, true))
    .orderBy(asc(documents.sortOrder), asc(documents.id))
    .limit(limit);
  return rows.map((d) => ({
    id: d.id,
    title: t3(d.title, locale),
    description: t3(d.description, locale),
    url: d.url,
    category: d.category,
  }));
}

/* --------------------------------- search --------------------------------- */

export async function searchContent(q: string, locale: Locale) {
  await ensureBootstrap();
  const term = `%${q.replace(/[%_\\]/g, "\\$&")}%`;
  const pageRows = await db
    .select({ slug: pages.slug, title: pageTranslations.title, description: pageTranslations.description, locale: pageTranslations.locale })
    .from(pageTranslations)
    .innerJoin(pages, eq(pages.id, pageTranslations.pageId))
    .where(
      and(
        eq(pages.status, "published"),
        eq(pageTranslations.status, "published"),
        or(ilike(pageTranslations.title, term), ilike(pageTranslations.description, term)),
      ),
    )
    .limit(30);
  const entryRows = await db
    .select({
      id: entries.id,
      type: entries.type,
      slug: entries.slug,
      title: entryTranslations.title,
      summary: entryTranslations.summary,
      locale: entryTranslations.locale,
    })
    .from(entryTranslations)
    .innerJoin(entries, eq(entries.id, entryTranslations.entryId))
    .where(
      and(
        eq(entries.isActive, true),
        eq(entryTranslations.status, "published"),
        or(ilike(entryTranslations.title, term), ilike(entryTranslations.summary, term), ilike(entryTranslations.body, term)),
      ),
    )
    .limit(40);
  // one hit per item, prefer the visitor's locale
  const rank = (l: string) => (l === locale ? 0 : 1);
  const seen = new Map<string, { kind: "page" | "entry"; title: string; summary: string; path: string; r: number }>();
  for (const p of pageRows) {
    const key = `p:${p.slug}`;
    const cur = seen.get(key);
    if (!cur || rank(p.locale) < cur.r)
      seen.set(key, { kind: "page", title: p.title, summary: p.description, path: p.slug === "home" ? "" : `/${p.slug}`, r: rank(p.locale) });
  }
  for (const e of entryRows) {
    const key = `e:${e.id}`;
    const cur = seen.get(key);
    if (!cur || rank(e.locale) < cur.r)
      seen.set(key, {
        kind: "entry",
        title: e.title,
        summary: e.summary,
        path: `/${ENTRY_ROUTE_BY_TYPE[e.type as EntryType]}/${e.slug}`,
        r: rank(e.locale),
      });
  }
  return [...seen.values()];
}

/* --------------------------------- sitemap --------------------------------- */

export async function getSitemapData() {
  await ensureBootstrap();
  const pageRows = await db
    .select({ slug: pages.slug, updatedAt: pages.updatedAt, locale: pageTranslations.locale })
    .from(pages)
    .innerJoin(pageTranslations, eq(pageTranslations.pageId, pages.id))
    .where(and(eq(pages.status, "published"), eq(pageTranslations.status, "published")));
  const entryRows = await db
    .select({ type: entries.type, slug: entries.slug, updatedAt: entries.updatedAt, locale: entryTranslations.locale })
    .from(entries)
    .innerJoin(entryTranslations, eq(entryTranslations.entryId, entries.id))
    .where(and(eq(entries.isActive, true), eq(entryTranslations.status, "published"), lte(entries.publishedAt, new Date())));
  const group = <T extends { locale: string }>(rows: T[], keyOf: (r: T) => string) => {
    const m = new Map<string, { row: T; locales: Locale[] }>();
    for (const r of rows) {
      const k = keyOf(r);
      const cur = m.get(k) ?? { row: r, locales: [] };
      if ((LOCALES as readonly string[]).includes(r.locale)) cur.locales.push(r.locale as Locale);
      m.set(k, cur);
    }
    return [...m.values()];
  };
  return {
    pages: group(pageRows, (r) => r.slug).map(({ row, locales }) => ({ path: row.slug === "home" ? "" : `/${row.slug}`, updatedAt: row.updatedAt, locales })),
    entries: group(entryRows, (r) => `${r.type}/${r.slug}`).map(({ row, locales }) => ({
      path: `/${ENTRY_ROUTE_BY_TYPE[row.type as EntryType]}/${row.slug}`,
      updatedAt: row.updatedAt,
      locales,
    })),
  };
}

export type { LocalizedText };
