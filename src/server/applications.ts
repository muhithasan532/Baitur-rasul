import { randomInt } from "crypto";
import { and, desc, eq, ilike, or, sql, gte, lte, count } from "drizzle-orm";
import { db } from "@/db";
import { applications, applicationNotes, users } from "@/db/schema";
import { applicationSchema, normalizeDigits, type ApplicationData } from "@/lib/application-schema";
import type { Locale } from "@/i18n/config";
import { APPLICATION_STATUSES, type ApplicationStatus } from "./permissions";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no ambiguous characters

function newReference() {
  let s = "";
  for (let i = 0; i < 6; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return `BR-${new Date().getUTCFullYear()}-${s}`;
}

export type SubmitResult =
  | { ok: true; reference: string }
  | { ok: false; errors: Record<string, string> };

export async function createApplication(raw: unknown, locale: Locale): Promise<SubmitResult> {
  const parsed = applicationSchema.safeParse(raw);
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { ok: false, errors };
  }
  const d: ApplicationData = parsed.data;
  const { website: _hp, agree: _agree, ...rest } = d;
  void _hp;
  void _agree;
  for (let attempt = 0; attempt < 5; attempt++) {
    const reference = newReference();
    try {
      await db.insert(applications).values({
        reference,
        locale,
        status: "new",
        guardianName: d.guardianName,
        studentName: d.studentName,
        phone: normalizeDigits(d.phoneA).replace(/[\s()-]/g, ""),
        data: { ...rest, age: normalizeDigits(rest.age), declarationAccepted: true },
      });
      return { ok: true, reference };
    } catch (e) {
      if (attempt === 4 || !String((e as Error).message).includes("unique")) throw e;
    }
  }
  throw new Error("Could not allocate reference");
}

export type ApplicationFilters = {
  q?: string;
  status?: string;
  from?: Date;
  to?: Date;
  includeArchived?: boolean;
  page?: number;
  pageSize?: number;
};

function whereFor(f: ApplicationFilters) {
  const c = [];
  if (f.status && (APPLICATION_STATUSES as readonly string[]).includes(f.status)) c.push(eq(applications.status, f.status));
  else if (!f.includeArchived) c.push(sql`${applications.status} <> 'archived'`);
  if (f.q) {
    const t = `%${f.q.replace(/[%_\\]/g, "\\$&")}%`;
    c.push(
      or(
        ilike(applications.reference, t),
        ilike(applications.guardianName, t),
        ilike(applications.studentName, t),
        ilike(applications.phone, `%${normalizeDigits(f.q)}%`),
      )!,
    );
  }
  if (f.from) c.push(gte(applications.createdAt, f.from));
  if (f.to) c.push(lte(applications.createdAt, f.to));
  return c.length ? and(...c) : undefined;
}

export async function listApplications(f: ApplicationFilters) {
  const pageSize = f.pageSize ?? 20;
  const page = Math.max(1, f.page ?? 1);
  const where = whereFor(f);
  const [{ n }] = await db.select({ n: count() }).from(applications).where(where);
  const rows = await db
    .select()
    .from(applications)
    .where(where)
    .orderBy(desc(applications.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize);
  return { rows, total: n, page, pageSize };
}

export async function listAllApplications(f: ApplicationFilters) {
  return db.select().from(applications).where(whereFor(f)).orderBy(desc(applications.createdAt)).limit(10000);
}

export async function getApplication(id: number) {
  const [app] = await db.select().from(applications).where(eq(applications.id, id)).limit(1);
  if (!app) return null;
  const notes = await db
    .select({ id: applicationNotes.id, body: applicationNotes.body, createdAt: applicationNotes.createdAt, author: users.name })
    .from(applicationNotes)
    .leftJoin(users, eq(users.id, applicationNotes.userId))
    .where(eq(applicationNotes.applicationId, id))
    .orderBy(desc(applicationNotes.createdAt));
  return { app, notes };
}

export async function applicationCounts() {
  const rows = await db.select({ status: applications.status, n: count() }).from(applications).groupBy(applications.status);
  const out: Record<string, number> = {};
  for (const r of rows) out[r.status] = r.n;
  return out;
}

export function isStatus(s: string): s is ApplicationStatus {
  return (APPLICATION_STATUSES as readonly string[]).includes(s);
}
