/**
 * Baitur Rasul — database schema (Drizzle ORM, PostgreSQL).
 *
 * Design notes
 * - All timestamps are stored in UTC (`timestamp` without time zone, always written as UTC instants).
 * - Translatable content lives in dedicated *_translations tables (one row per locale) with an
 *   explicit workflow status: draft | review | published. A missing row == "not translated".
 * - Small, purely presentational translatable values (menu labels, image alt text) use a
 *   {bn,en,ar} JSON object to avoid an explosion of tiny tables.
 * - Only portable column types are used (serial, text, integer, boolean, timestamp, jsonb/json),
 *   so a port to MySQL/SQLite is a matter of swapping the `drizzle-orm/*-core` import
 *   (see docs/DATABASE.md).
 */
import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

export type LocalizedText = { bn?: string; en?: string; ar?: string };

const createdAt = () => timestamp("created_at").notNull().defaultNow();
const updatedAt = () => timestamp("updated_at").notNull().defaultNow();

/* ----------------------------- Auth & RBAC ----------------------------- */

export const roles = pgTable("roles", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  permissions: jsonb("permissions").$type<string[]>().notNull().default([]),
  createdAt: createdAt(),
});

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    email: text("email").notNull().unique(),
    name: text("name").notNull(),
    passwordHash: text("password_hash").notNull(),
    roleId: integer("role_id")
      .notNull()
      .references(() => roles.id),
    active: boolean("active").notNull().default(true),
    lastLoginAt: timestamp("last_login_at"),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("users_role_idx").on(t.roleId)],
);

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(), // sha256 of the session token
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at").notNull(),
    ip: text("ip"),
    userAgent: text("user_agent"),
    createdAt: createdAt(),
  },
  (t) => [index("sessions_user_idx").on(t.userId)],
);

/* ------------------------------- Media -------------------------------- */

export const media = pgTable(
  "media",
  {
    id: serial("id").primaryKey(),
    storage: text("storage").notNull().default("local"), // local | s3
    storageKey: text("storage_key").notNull(),
    url: text("url").notNull(),
    originalName: text("original_name").notNull(),
    mime: text("mime").notNull(),
    size: integer("size").notNull(),
    kind: text("kind").notNull().default("image"), // image | document
    alt: jsonb("alt").$type<LocalizedText>().notNull().default({}),
    title: jsonb("title").$type<LocalizedText>().notNull().default({}),
    uploadedBy: integer("uploaded_by").references(() => users.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("media_kind_idx").on(t.kind)],
);

/* ------------------------------- Pages -------------------------------- */

export const pages = pgTable("pages", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(), // "home" is the homepage
  template: text("template").notNull().default("default"),
  status: text("status").notNull().default("draft"), // draft | published
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const pageTranslations = pgTable(
  "page_translations",
  {
    id: serial("id").primaryKey(),
    pageId: integer("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    locale: text("locale").notNull(),
    title: text("title").notNull().default(""),
    description: text("description").notNull().default(""),
    seoTitle: text("seo_title").notNull().default(""),
    seoDescription: text("seo_description").notNull().default(""),
    status: text("status").notNull().default("draft"), // draft | review | published
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("page_tr_unique").on(t.pageId, t.locale)],
);

export const pageSections = pgTable(
  "page_sections",
  {
    id: serial("id").primaryKey(),
    pageId: integer("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    enabled: boolean("enabled").notNull().default(true),
    config: jsonb("config").$type<Record<string, unknown>>().notNull().default({}),
  },
  (t) => [index("sections_page_idx").on(t.pageId, t.sortOrder)],
);

export const sectionTranslations = pgTable(
  "section_translations",
  {
    id: serial("id").primaryKey(),
    sectionId: integer("section_id")
      .notNull()
      .references(() => pageSections.id, { onDelete: "cascade" }),
    locale: text("locale").notNull(),
    content: jsonb("content").$type<Record<string, unknown>>().notNull().default({}),
  },
  (t) => [uniqueIndex("section_tr_unique").on(t.sectionId, t.locale)],
);

/* ----------------- Entries: programs / news / notices / events ----------------- */

export const entries = pgTable(
  "entries",
  {
    id: serial("id").primaryKey(),
    type: text("type").notNull(), // program | news | notice | event
    slug: text("slug").notNull(),
    imageUrl: text("image_url"),
    featured: boolean("featured").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    publishedAt: timestamp("published_at").notNull().defaultNow(), // UTC
    startsAt: timestamp("starts_at"), // events, UTC
    endsAt: timestamp("ends_at"), // events, UTC
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex("entries_type_slug").on(t.type, t.slug),
    index("entries_type_pub_idx").on(t.type, t.publishedAt),
  ],
);

export const entryTranslations = pgTable(
  "entry_translations",
  {
    id: serial("id").primaryKey(),
    entryId: integer("entry_id")
      .notNull()
      .references(() => entries.id, { onDelete: "cascade" }),
    locale: text("locale").notNull(),
    title: text("title").notNull().default(""),
    summary: text("summary").notNull().default(""),
    body: text("body").notNull().default(""),
    location: text("location").notNull().default(""),
    seoTitle: text("seo_title").notNull().default(""),
    seoDescription: text("seo_description").notNull().default(""),
    status: text("status").notNull().default("draft"),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex("entry_tr_unique").on(t.entryId, t.locale)],
);

/* -------------------------- Gallery & documents -------------------------- */

export const galleryCategories = pgTable("gallery_categories", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  title: jsonb("title").$type<LocalizedText>().notNull().default({}),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const galleryImages = pgTable(
  "gallery_images",
  {
    id: serial("id").primaryKey(),
    categoryId: integer("category_id").references(() => galleryCategories.id, { onDelete: "set null" }),
    url: text("url").notNull(),
    alt: jsonb("alt").$type<LocalizedText>().notNull().default({}),
    caption: jsonb("caption").$type<LocalizedText>().notNull().default({}),
    isDemo: boolean("is_demo").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index("gallery_cat_idx").on(t.categoryId)],
);

export const documents = pgTable("documents", {
  id: serial("id").primaryKey(),
  title: jsonb("title").$type<LocalizedText>().notNull().default({}),
  description: jsonb("description").$type<LocalizedText>().notNull().default({}),
  url: text("url").notNull(),
  category: text("category").notNull().default("general"),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: createdAt(),
});

/* ------------------------- Navigation & settings ------------------------- */

export const navItems = pgTable(
  "nav_items",
  {
    id: serial("id").primaryKey(),
    menu: text("menu").notNull(), // header | footer
    parentId: integer("parent_id"),
    label: jsonb("label").$type<LocalizedText>().notNull().default({}),
    href: text("href").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    visible: boolean("visible").notNull().default(true),
  },
  (t) => [index("nav_menu_idx").on(t.menu, t.sortOrder)],
);

export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<Record<string, unknown>>().notNull().default({}),
  updatedAt: updatedAt(),
});

/* ------------------------------ Applications ------------------------------ */

export const applications = pgTable(
  "applications",
  {
    id: serial("id").primaryKey(),
    reference: text("reference").notNull().unique(),
    status: text("status").notNull().default("new"), // new | under_review | interview_scheduled | approved | rejected | archived
    locale: text("locale").notNull().default("bn"),
    guardianName: text("guardian_name").notNull(),
    studentName: text("student_name").notNull(),
    phone: text("phone").notNull(),
    data: jsonb("data").$type<Record<string, unknown>>().notNull().default({}),
    interviewAt: timestamp("interview_at"), // UTC
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index("applications_status_idx").on(t.status), index("applications_created_idx").on(t.createdAt)],
);

export const applicationNotes = pgTable(
  "application_notes",
  {
    id: serial("id").primaryKey(),
    applicationId: integer("application_id")
      .notNull()
      .references(() => applications.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    body: text("body").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("app_notes_app_idx").on(t.applicationId)],
);

/* -------------------------------- Audit -------------------------------- */

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    userEmail: text("user_email"),
    action: text("action").notNull(),
    entity: text("entity"),
    entityId: text("entity_id"),
    meta: jsonb("meta").$type<Record<string, unknown>>().notNull().default({}),
    ip: text("ip"),
    createdAt: createdAt(),
  },
  (t) => [index("audit_created_idx").on(t.createdAt)],
);

