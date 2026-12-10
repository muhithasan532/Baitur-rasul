"use server";

import { redirect } from "next/navigation";
import { and, eq, inArray, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  applicationNotes,
  applications,
  documents,
  entries,
  entryTranslations,
  galleryCategories,
  galleryImages,
  media,
  navItems,
  pageSections,
  pageTranslations,
  pages,
  roles,
  sectionTranslations,
  users,
} from "@/db/schema";
import { LOCALES, type Locale } from "@/i18n/config";
import { SECTION_TYPES } from "@/lib/sections";
import { slugify } from "@/lib/utils";
import { zonedToUtc } from "@/lib/datetime";
import { assertPermission, createSession, destroySession, hasAnyUser, hashPassword, verifyPassword, getCurrentUser } from "@/server/auth";
import { logAudit } from "@/server/audit";
import { getClientIp, rateLimit } from "@/server/security";
import { getSettings, saveSetting, type SiteSettings } from "@/server/settings";
import { findMediaUsage } from "@/server/admin";
import { deleteFile } from "@/server/storage";
import { isStatus } from "@/server/applications";

export type Result = { ok: true; id?: number; message?: string } | { ok: false; error: string };
const fail = (error: string): Result => ({ ok: false, error });

/* ------------------------------ authentication ------------------------------ */

export type AuthState = { error?: string };
const DUMMY_HASH = "scrypt$00000000000000000000000000000000$" + "0".repeat(128);

export async function loginAction(_prev: AuthState, fd: FormData): Promise<AuthState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const ip = await getClientIp();
  if (!rateLimit(`login:${ip}`, 10, 15 * 60_000) || !rateLimit(`login:${email}`, 6, 15 * 60_000)) {
    return { error: "Too many attempts. Try again in a few minutes." };
  }
  const [u] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  const ok = await verifyPassword(password, u?.passwordHash ?? DUMMY_HASH);
  if (!u || !ok || !u.active) {
    await logAudit("auth.login_failed", "user", email, {}, null);
    return { error: "Invalid email or password." };
  }
  await createSession(u.id);
  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, u.id));
  await logAudit("auth.login", "user", u.id, {}, { id: u.id, email: u.email });
  redirect("/admin");
}

export async function setupAction(_prev: AuthState, fd: FormData): Promise<AuthState> {
  if (await hasAnyUser()) return { error: "Setup has already been completed." };
  const ip = await getClientIp();
  if (!rateLimit(`setup:${ip}`, 5, 15 * 60_000)) return { error: "Too many attempts." };
  const required = process.env.ADMIN_SETUP_TOKEN;
  if (required && String(fd.get("token") ?? "") !== required) return { error: "Invalid setup token." };
  const parsed = z
    .object({ name: z.string().trim().min(2).max(100), email: z.string().trim().toLowerCase().email(), password: z.string().min(12, "Password must be at least 12 characters").max(200) })
    .safeParse({ name: fd.get("name"), email: fd.get("email"), password: fd.get("password") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  if (parsed.data.password !== String(fd.get("confirm") ?? "")) return { error: "Passwords do not match." };
  const [role] = await db.select().from(roles).where(eq(roles.key, "super_admin")).limit(1);
  const [u] = await db
    .insert(users)
    .values({ name: parsed.data.name, email: parsed.data.email, passwordHash: await hashPassword(parsed.data.password), roleId: role.id })
    .returning();
  await createSession(u.id);
  await logAudit("auth.setup", "user", u.id, {}, { id: u.id, email: u.email });
  redirect("/admin");
}

export async function logoutAction() {
  await logAudit("auth.logout", "user");
  await destroySession();
  redirect("/admin/login");
}

/* --------------------------------- entries --------------------------------- */

const localeKeys = LOCALES as readonly Locale[];
const trStatus = z.enum(["not_translated", "draft", "review", "published"]);
const dateParts = z.object({ date: z.string().max(10), time: z.string().max(5) });
const safeUrl = z.string().trim().max(600).refine((v) => v === "" || v.startsWith("/") || /^https?:\/\//.test(v), "Invalid URL");

const entrySchema = z.object({
  id: z.number().int().optional(),
  type: z.enum(["program", "news", "notice", "event"]),
  slug: z.string().trim().max(120),
  imageUrl: safeUrl,
  featured: z.boolean(),
  isActive: z.boolean(),
  sortOrder: z.number().int().min(-9999).max(9999),
  publishedAt: dateParts,
  startsAt: dateParts.optional(),
  endsAt: dateParts.optional(),
  translations: z.record(
    z.string(),
    z.object({
      title: z.string().trim().max(300),
      summary: z.string().trim().max(1000),
      body: z.string().max(40000),
      location: z.string().trim().max(300),
      seoTitle: z.string().trim().max(200),
      seoDescription: z.string().trim().max(400),
      status: trStatus,
    }),
  ),
});
export type EntryInput = z.input<typeof entrySchema>;

export async function saveEntry(input: EntryInput): Promise<Result> {
  const user = await assertPermission("content.manage");
  const p = entrySchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Invalid data");
  const d = p.data;
  const tz = (await getSettings()).datetime.timezone;
  const tr = d.translations;
  const filled = localeKeys.filter((l) => tr[l] && (tr[l].title || tr[l].body || tr[l].summary));
  if (!filled.length) return fail("Add a title in at least one language.");
  for (const l of filled) if (tr[l].status !== "not_translated" && !tr[l].title) return fail(`Title is required for ${l.toUpperCase()}.`);
  const slug = slugify(d.slug || tr.en?.title || tr.bn?.title || tr.ar?.title || "");
  const dup = await db.select({ id: entries.id }).from(entries).where(and(eq(entries.type, d.type), eq(entries.slug, slug), d.id ? ne(entries.id, d.id) : undefined)).limit(1);
  if (dup.length) return fail("Slug is already used by another item.");
  const pub = zonedToUtc(d.publishedAt.date, d.publishedAt.time || "00:00", tz) ?? new Date();
  const starts = d.startsAt?.date ? zonedToUtc(d.startsAt.date, d.startsAt.time || "00:00", tz) : null;
  const ends = d.endsAt?.date ? zonedToUtc(d.endsAt.date, d.endsAt.time || "00:00", tz) : null;
  const values = { type: d.type, slug, imageUrl: d.imageUrl || null, featured: d.featured, isActive: d.isActive, sortOrder: d.sortOrder, publishedAt: pub, startsAt: starts, endsAt: ends, updatedAt: new Date() };
  let id = d.id;
  await db.transaction(async (tx) => {
    if (id) await tx.update(entries).set(values).where(eq(entries.id, id));
    else id = (await tx.insert(entries).values(values).returning({ id: entries.id }))[0].id;
    for (const l of localeKeys) {
      const t = tr[l];
      if (!t || t.status === "not_translated" || (!t.title && !t.body && !t.summary)) {
        await tx.delete(entryTranslations).where(and(eq(entryTranslations.entryId, id!), eq(entryTranslations.locale, l)));
        continue;
      }
      await tx
        .insert(entryTranslations)
        .values({ entryId: id!, locale: l, ...t, updatedAt: new Date() })
        .onConflictDoUpdate({ target: [entryTranslations.entryId, entryTranslations.locale], set: { ...t, updatedAt: new Date() } });
    }
  });
  await logAudit(d.id ? "entry.update" : "entry.create", d.type, id, { slug }, user);
  return { ok: true, id };
}

export async function deleteEntry(id: number): Promise<Result> {
  const user = await assertPermission("content.manage");
  await db.delete(entries).where(eq(entries.id, id));
  await logAudit("entry.delete", "entry", id, {}, user);
  return { ok: true };
}

/* ---------------------------------- pages ---------------------------------- */

function clean(v: unknown, max = 20000): string {
  return typeof v === "string" ? v.slice(0, max) : "";
}

function sanitizeContent(type: string, raw: Record<string, unknown>): Record<string, unknown> {
  const def = SECTION_TYPES[type];
  const out: Record<string, unknown> = {};
  if (!def) return out;
  for (const f of def.fields) {
    if (f.kind === "items") {
      const arr = Array.isArray(raw[f.key]) ? (raw[f.key] as Record<string, unknown>[]) : [];
      out[f.key] = arr.slice(0, 40).map((it) => Object.fromEntries((f.items ?? []).map((sf) => [sf.key, clean(it?.[sf.key], 2000)])));
    } else out[f.key] = clean(raw[f.key], f.kind === "richtext" ? 60000 : 2000);
  }
  return out;
}

function sanitizeConfig(type: string, raw: Record<string, unknown>): Record<string, unknown> {
  const def = SECTION_TYPES[type];
  const out: Record<string, unknown> = {};
  for (const c of def?.config ?? []) {
    const v = raw[c.key];
    if (c.kind === "number") out[c.key] = Math.min(60, Math.max(1, Number(v) || Number(c.default) || 6));
    else if (c.kind === "select") out[c.key] = c.options?.some((o) => o.value === v) ? v : c.default;
    else out[c.key] = safeUrl.safeParse(typeof v === "string" ? v : "").success ? v : "";
  }
  return out;
}

const pageSchema = z.object({
  id: z.number().int(),
  slug: z.string().trim().min(1).max(80),
  status: z.enum(["draft", "published"]),
  translations: z.record(
    z.string(),
    z.object({
      title: z.string().trim().max(300),
      description: z.string().trim().max(1000),
      seoTitle: z.string().trim().max(200),
      seoDescription: z.string().trim().max(400),
      status: trStatus,
    }),
  ),
  sections: z
    .array(
      z.object({
        id: z.number().int().optional(),
        type: z.string(),
        enabled: z.boolean(),
        config: z.record(z.string(), z.unknown()),
        content: z.record(z.string(), z.record(z.string(), z.unknown())),
      }),
    )
    .max(60),
});
export type PageInput = z.input<typeof pageSchema>;

export async function createPage(title: string, slugIn: string): Promise<Result> {
  const user = await assertPermission("pages.manage");
  const slug = slugify(slugIn || title);
  if (!title.trim()) return fail("Title is required.");
  if (["admin", "api", "news", "notices", "events", "programs", "gallery", "documents", "contact", "location", "search"].includes(slug)) return fail("This slug is reserved.");
  const dup = await db.select({ id: pages.id }).from(pages).where(eq(pages.slug, slug)).limit(1);
  if (dup.length) return fail("A page with this slug already exists.");
  const [p] = await db.insert(pages).values({ slug, status: "draft" }).returning();
  await db.insert(pageTranslations).values({ pageId: p.id, locale: "bn", title: title.trim(), status: "draft" });
  await logAudit("page.create", "page", p.id, { slug }, user);
  return { ok: true, id: p.id };
}

export async function deletePage(id: number): Promise<Result> {
  const user = await assertPermission("pages.manage");
  const [p] = await db.select().from(pages).where(eq(pages.id, id)).limit(1);
  if (!p) return fail("Not found");
  if (p.slug === "home") return fail("The homepage cannot be deleted.");
  await db.delete(pages).where(eq(pages.id, id));
  await logAudit("page.delete", "page", id, { slug: p.slug }, user);
  return { ok: true };
}

export async function savePage(input: PageInput): Promise<Result> {
  const user = await assertPermission("pages.manage");
  const p = pageSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Invalid data");
  const d = p.data;
  const slug = d.slug === "home" ? "home" : slugify(d.slug);
  const dup = await db.select({ id: pages.id }).from(pages).where(and(eq(pages.slug, slug), ne(pages.id, d.id))).limit(1);
  if (dup.length) return fail("Slug is already used by another page.");
  for (const l of localeKeys) {
    const t = d.translations[l];
    if (t && t.status !== "not_translated" && !t.title) return fail(`Title is required for ${l.toUpperCase()}.`);
  }
  if (d.status === "published" && !localeKeys.some((l) => d.translations[l]?.status === "published")) {
    return fail("Publish at least one language translation before publishing the page.");
  }
  await db.transaction(async (tx) => {
    await tx.update(pages).set({ slug, status: d.status, updatedAt: new Date() }).where(eq(pages.id, d.id));
    for (const l of localeKeys) {
      const t = d.translations[l];
      if (!t || t.status === "not_translated") {
        await tx.delete(pageTranslations).where(and(eq(pageTranslations.pageId, d.id), eq(pageTranslations.locale, l)));
        continue;
      }
      await tx
        .insert(pageTranslations)
        .values({ pageId: d.id, locale: l, ...t, updatedAt: new Date() })
        .onConflictDoUpdate({ target: [pageTranslations.pageId, pageTranslations.locale], set: { ...t, updatedAt: new Date() } });
    }
    const existing = await tx.select({ id: pageSections.id }).from(pageSections).where(eq(pageSections.pageId, d.id));
    const keep = new Set(d.sections.map((s) => s.id).filter((x): x is number => !!x && existing.some((e) => e.id === x)));
    const drop = existing.map((e) => e.id).filter((x) => !keep.has(x));
    if (drop.length) await tx.delete(pageSections).where(inArray(pageSections.id, drop));
    let order = 0;
    for (const s of d.sections) {
      if (!SECTION_TYPES[s.type]) continue;
      const vals = { pageId: d.id, type: s.type, enabled: s.enabled, sortOrder: order++, config: sanitizeConfig(s.type, s.config) };
      let sid: number;
      if (s.id && keep.has(s.id)) {
        await tx.update(pageSections).set(vals).where(eq(pageSections.id, s.id));
        sid = s.id;
      } else sid = (await tx.insert(pageSections).values(vals).returning({ id: pageSections.id }))[0].id;
      for (const l of localeKeys) {
        const raw = s.content[l];
        if (!raw) continue;
        const content = sanitizeContent(s.type, raw);
        await tx
          .insert(sectionTranslations)
          .values({ sectionId: sid, locale: l, content })
          .onConflictDoUpdate({ target: [sectionTranslations.sectionId, sectionTranslations.locale], set: { content } });
      }
    }
  });
  await logAudit("page.update", "page", d.id, { slug, status: d.status }, user);
  return { ok: true, id: d.id };
}

/* ------------------------- documents, gallery, navigation ------------------------- */

const l3 = z.object({ bn: z.string().max(500).optional(), en: z.string().max(500).optional(), ar: z.string().max(500).optional() });

const docSchema = z.object({
  id: z.number().int().optional(),
  title: l3,
  description: l3,
  url: safeUrl.refine((v) => v !== "", "File URL is required"),
  category: z.string().max(60),
  isActive: z.boolean(),
  sortOrder: z.number().int(),
});
export async function saveDocument(input: z.input<typeof docSchema>): Promise<Result> {
  const user = await assertPermission("content.manage");
  const p = docSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Invalid data");
  const { id, ...v } = p.data;
  if (!v.title.bn && !v.title.en && !v.title.ar) return fail("Add a title.");
  let rid = id;
  if (id) await db.update(documents).set(v).where(eq(documents.id, id));
  else rid = (await db.insert(documents).values(v).returning({ id: documents.id }))[0].id;
  await logAudit("document.save", "document", rid, {}, user);
  return { ok: true, id: rid };
}
export async function deleteDocument(id: number): Promise<Result> {
  const user = await assertPermission("content.manage");
  await db.delete(documents).where(eq(documents.id, id));
  await logAudit("document.delete", "document", id, {}, user);
  return { ok: true };
}

const catSchema = z.object({ id: z.number().int().optional(), slug: z.string().max(60), title: l3, sortOrder: z.number().int() });
export async function saveCategory(input: z.input<typeof catSchema>): Promise<Result> {
  const user = await assertPermission("content.manage");
  const p = catSchema.safeParse(input);
  if (!p.success) return fail("Invalid data");
  const { id, ...v } = p.data;
  const slug = slugify(v.slug || v.title.en || v.title.bn || v.title.ar || "");
  let rid = id;
  try {
    if (id) await db.update(galleryCategories).set({ ...v, slug }).where(eq(galleryCategories.id, id));
    else rid = (await db.insert(galleryCategories).values({ ...v, slug }).returning({ id: galleryCategories.id }))[0].id;
  } catch {
    return fail("Slug already exists.");
  }
  await logAudit("gallery.category.save", "gallery_category", rid, {}, user);
  return { ok: true, id: rid };
}
export async function deleteCategory(id: number): Promise<Result> {
  const user = await assertPermission("content.manage");
  await db.delete(galleryCategories).where(eq(galleryCategories.id, id));
  await logAudit("gallery.category.delete", "gallery_category", id, {}, user);
  return { ok: true };
}

const imgSchema = z.object({
  id: z.number().int().optional(),
  categoryId: z.number().int().nullable(),
  url: safeUrl.refine((v) => v !== "", "Image is required"),
  alt: l3,
  caption: l3,
  isDemo: z.boolean(),
  sortOrder: z.number().int(),
});
export async function saveGalleryImage(input: z.input<typeof imgSchema>): Promise<Result> {
  const user = await assertPermission("content.manage");
  const p = imgSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Invalid data");
  const { id, ...v } = p.data;
  let rid = id;
  if (id) await db.update(galleryImages).set(v).where(eq(galleryImages.id, id));
  else rid = (await db.insert(galleryImages).values(v).returning({ id: galleryImages.id }))[0].id;
  await logAudit("gallery.image.save", "gallery_image", rid, {}, user);
  return { ok: true, id: rid };
}
export async function deleteGalleryImage(id: number): Promise<Result> {
  const user = await assertPermission("content.manage");
  await db.delete(galleryImages).where(eq(galleryImages.id, id));
  await logAudit("gallery.image.delete", "gallery_image", id, {}, user);
  return { ok: true };
}

const navSchema = z.object({
  menu: z.enum(["header", "footer"]),
  items: z
    .array(z.object({ label: l3, href: z.string().trim().min(1).max(300), visible: z.boolean(), parent: z.number().int().nullable() }))
    .max(80),
});
export async function saveNavigation(input: z.input<typeof navSchema>): Promise<Result> {
  const user = await assertPermission("navigation.manage");
  const p = navSchema.safeParse(input);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Invalid data");
  const { menu, items } = p.data;
  if (items.some((i) => !(i.label.bn || i.label.en || i.label.ar))) return fail("Every menu item needs a label.");
  if (items.some((i) => !i.href.startsWith("/") && !/^(https?:|mailto:|tel:)/.test(i.href))) return fail("Links must start with / or http(s)://");
  await db.transaction(async (tx) => {
    await tx.delete(navItems).where(eq(navItems.menu, menu));
    const ids: number[] = [];
    // parents first so that child rows can reference real ids
    const order = [...items.keys()].sort((a, b) => Number(items[a].parent !== null) - Number(items[b].parent !== null));
    const idByIndex = new Map<number, number>();
    for (const idx of order) {
      const it = items[idx];
      const parentId = it.parent !== null && it.parent !== idx ? (idByIndex.get(it.parent) ?? null) : null;
      const [r] = await tx.insert(navItems).values({ menu, label: it.label, href: it.href, visible: it.visible, sortOrder: idx, parentId }).returning({ id: navItems.id });
      idByIndex.set(idx, r.id);
      ids.push(r.id);
    }
  });
  await logAudit("navigation.save", "navigation", menu, { count: items.length }, user);
  return { ok: true };
}

/* ----------------------------------- media ----------------------------------- */

export async function updateMedia(id: number, alt: { bn?: string; en?: string; ar?: string }, title: { bn?: string; en?: string; ar?: string }): Promise<Result> {
  const user = await assertPermission("media.manage");
  const a = l3.safeParse(alt);
  const t = l3.safeParse(title);
  if (!a.success || !t.success) return fail("Invalid data");
  await db.update(media).set({ alt: a.data, title: t.data, updatedAt: new Date() }).where(eq(media.id, id));
  await logAudit("media.update", "media", id, {}, user);
  return { ok: true };
}

export async function deleteMedia(id: number): Promise<Result> {
  const user = await assertPermission("media.manage");
  const [m] = await db.select().from(media).where(eq(media.id, id)).limit(1);
  if (!m) return fail("Not found");
  const usage = await findMediaUsage(m.url);
  if (usage.length) return fail(`In use: ${usage.slice(0, 4).join(", ")}${usage.length > 4 ? "…" : ""}. Remove the references first.`);
  await deleteFile(m.storage, m.storageKey);
  await db.delete(media).where(eq(media.id, id));
  await logAudit("media.delete", "media", id, { name: m.originalName }, user);
  return { ok: true };
}

/* -------------------------------- applications -------------------------------- */

export async function setApplicationStatus(id: number, status: string, interview?: { date: string; time: string }): Promise<Result> {
  const user = await assertPermission("applications.manage");
  if (!isStatus(status)) return fail("Invalid status");
  const tz = (await getSettings()).datetime.timezone;
  const interviewAt = status === "interview_scheduled" && interview?.date ? zonedToUtc(interview.date, interview.time || "10:00", tz) : undefined;
  await db
    .update(applications)
    .set({ status, updatedAt: new Date(), ...(status === "interview_scheduled" ? { interviewAt: interviewAt ?? null } : {}) })
    .where(eq(applications.id, id));
  await logAudit("application.status", "application", id, { status }, user);
  return { ok: true };
}

export async function addApplicationNote(id: number, body: string): Promise<Result> {
  const user = await assertPermission("applications.manage");
  const text = body.trim().slice(0, 4000);
  if (!text) return fail("Note is empty");
  await db.insert(applicationNotes).values({ applicationId: id, userId: user.id, body: text });
  await logAudit("application.note", "application", id, {}, user);
  return { ok: true };
}

export async function deleteApplication(id: number): Promise<Result> {
  const user = await assertPermission("applications.manage");
  await db.delete(applications).where(eq(applications.id, id));
  await logAudit("application.delete", "application", id, {}, user);
  return { ok: true };
}

/* ---------------------------------- settings ---------------------------------- */

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a 6-digit hex colour like #0b5d46");
const url = safeUrl;
const settingSchemas: Record<string, z.ZodType<Record<string, unknown>>> = {
  site: z.object({ name: l3, tagline: l3, logoUrl: url, logoDarkUrl: url, faviconUrl: url, ogImage: url }),
  contact: z.object({
    phone: z.string().max(40),
    phone2: z.string().max(40),
    whatsapp: z.string().max(40),
    email: z.union([z.literal(""), z.string().email()]),
    website: url,
    address: l3,
    head: l3,
    directions: z.object({ bn: z.string().max(3000).optional(), en: z.string().max(3000).optional(), ar: z.string().max(3000).optional() }),
  }),
  social: z.object({ facebook: url, youtube: url, twitter: url, instagram: url }),
  map: z.object({
    provider: z.literal("osm"),
    lat: z.number().min(-90).max(90).nullable(),
    lng: z.number().min(-180).max(180).nullable(),
    zoom: z.number().int().min(1).max(19),
    label: l3,
  }),
  datetime: z.object({
    calendar: z.enum(["gregorian", "hijri", "both"]),
    hijriAdjust: z.number().int().min(-3).max(3),
    timezone: z.string().refine((tz) => {
      try {
        new Intl.DateTimeFormat("en", { timeZone: tz });
        return true;
      } catch {
        return false;
      }
    }, "Unknown time zone"),
    numerals: z.enum(["native", "latin"]),
  }),
  theme: z.object({
    defaultMode: z.enum(["light", "dark", "system"]),
    light: z.object({ primary: hexColor, accent: hexColor }),
    dark: z.object({ primary: hexColor, accent: hexColor }),
    headerStyle: z.enum(["surface", "brand"]),
    footerStyle: z.enum(["surface", "brand"]),
  }),
  admission: z.object({ open: z.boolean() }),
};

export async function saveSettings(key: keyof SiteSettings, value: unknown): Promise<Result> {
  const user = await assertPermission("settings.manage");
  const schema = settingSchemas[key];
  if (!schema) return fail("Unknown settings group");
  const p = schema.safeParse(value);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Invalid data");
  const v = p.data;
  if (key === "map" && ((v.lat === null) !== (v.lng === null))) return fail("Provide both latitude and longitude, or leave both empty.");
  await saveSetting(key, v);
  await logAudit("settings.update", "settings", key, {}, user);
  return { ok: true };
}

/* ------------------------------------ users ------------------------------------ */

export async function createUser(fd: { name: string; email: string; password: string; roleKey: string }): Promise<Result> {
  const actor = await assertPermission("users.manage");
  const p = z
    .object({ name: z.string().trim().min(2).max(100), email: z.string().trim().toLowerCase().email(), password: z.string().min(12, "Password must be at least 12 characters").max(200), roleKey: z.string() })
    .safeParse(fd);
  if (!p.success) return fail(p.error.issues[0]?.message ?? "Invalid data");
  const [role] = await db.select().from(roles).where(eq(roles.key, p.data.roleKey)).limit(1);
  if (!role) return fail("Unknown role");
  const dup = await db.select({ id: users.id }).from(users).where(eq(users.email, p.data.email)).limit(1);
  if (dup.length) return fail("Email already in use");
  const [u] = await db.insert(users).values({ name: p.data.name, email: p.data.email, passwordHash: await hashPassword(p.data.password), roleId: role.id }).returning();
  await logAudit("user.create", "user", u.id, { role: role.key }, actor);
  return { ok: true, id: u.id };
}

export async function updateUser(id: number, patch: { roleKey?: string; active?: boolean; password?: string }): Promise<Result> {
  const actor = await assertPermission("users.manage");
  const me = await getCurrentUser();
  const set: Partial<typeof users.$inferInsert> = { updatedAt: new Date() };
  if (patch.roleKey) {
    const [role] = await db.select().from(roles).where(eq(roles.key, patch.roleKey)).limit(1);
    if (!role) return fail("Unknown role");
    if (me?.id === id && role.key !== "super_admin") return fail("You cannot change your own role.");
    set.roleId = role.id;
  }
  if (typeof patch.active === "boolean") {
    if (me?.id === id && !patch.active) return fail("You cannot deactivate yourself.");
    set.active = patch.active;
  }
  if (patch.password) {
    if (patch.password.length < 12) return fail("Password must be at least 12 characters");
    set.passwordHash = await hashPassword(patch.password);
  }
  const demoting = (patch.roleKey && patch.roleKey !== "super_admin") || patch.active === false;
  if (demoting) {
    const admins = await db
      .select({ id: users.id })
      .from(users)
      .innerJoin(roles, eq(roles.id, users.roleId))
      .where(and(eq(roles.key, "super_admin"), eq(users.active, true)));
    if (admins.some((a) => a.id === id) && admins.length === 1) return fail("At least one active Super Admin is required.");
  }
  await db.update(users).set(set).where(eq(users.id, id));
  await logAudit("user.update", "user", id, { fields: Object.keys(patch) }, actor);
  return { ok: true };
}

