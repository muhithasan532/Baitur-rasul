import { desc, eq, ilike, and, sql } from "drizzle-orm";
import { db } from "@/db";
import { media, entries, galleryImages, documents, pageSections, siteSettings } from "@/db/schema";
import { getCurrentUser, can } from "@/server/auth";
import { isSameOrigin } from "@/server/security";
import { ALLOWED_TYPES, MAX_UPLOAD_BYTES, deleteFile, mimeMatches, saveFile, sniffMime } from "@/server/storage";
import { logAudit } from "@/server/audit";

export const dynamic = "force-dynamic";

async function authorise(write: boolean) {
  const user = await getCurrentUser();
  if (!user) return null;
  if (write) return can(user, "media.manage") ? user : null;
  return can(user, "media.manage") || can(user, "content.manage") || can(user, "pages.manage") || can(user, "settings.manage") ? user : null;
}

export async function GET(req: Request) {
  if (!(await authorise(false))) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const kind = searchParams.get("kind");
  const q = searchParams.get("q")?.trim();
  const conds = [];
  if (kind === "image" || kind === "document") conds.push(eq(media.kind, kind));
  if (q) conds.push(ilike(media.originalName, `%${q.replace(/[%_\\]/g, "\\$&")}%`));
  const rows = await db.select().from(media).where(conds.length ? and(...conds) : undefined).orderBy(desc(media.createdAt)).limit(300);
  return Response.json({ items: rows });
}

export async function POST(req: Request) {
  if (!isSameOrigin(req)) return Response.json({ error: "Bad origin" }, { status: 403 });
  const user = await authorise(true);
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const fd = await req.formData();
  const file = fd.get("file");
  if (!(file instanceof File)) return Response.json({ error: "No file" }, { status: 400 });
  if (file.size > MAX_UPLOAD_BYTES) return Response.json({ error: "File is larger than 12 MB" }, { status: 413 });
  const claimed = file.type;
  if (!ALLOWED_TYPES[claimed]) return Response.json({ error: "Unsupported file type" }, { status: 415 });
  const buf = Buffer.from(await file.arrayBuffer());
  if (!mimeMatches(claimed, sniffMime(buf))) return Response.json({ error: "File content does not match its type" }, { status: 415 });
  const stored = await saveFile(buf, claimed);
  const replaceId = Number(fd.get("replaceId")) || null;

  if (replaceId) {
    const [old] = await db.select().from(media).where(eq(media.id, replaceId)).limit(1);
    if (!old) return Response.json({ error: "Not found" }, { status: 404 });
    if (ALLOWED_TYPES[claimed].kind !== old.kind) return Response.json({ error: "Replacement must be the same kind of file" }, { status: 415 });
    const [row] = await db
      .update(media)
      .set({ storage: stored.storage, storageKey: stored.key, url: stored.url, mime: claimed, size: buf.length, originalName: file.name.slice(0, 200), updatedAt: new Date() })
      .where(eq(media.id, replaceId))
      .returning();
    // keep references working: rewrite old URL → new URL everywhere it is used
    await db.update(entries).set({ imageUrl: stored.url }).where(eq(entries.imageUrl, old.url));
    await db.update(galleryImages).set({ url: stored.url }).where(eq(galleryImages.url, old.url));
    await db.update(documents).set({ url: stored.url }).where(eq(documents.url, old.url));
    await db.execute(sql`update ${pageSections} set config = replace(config::text, ${old.url}, ${stored.url})::jsonb where config::text like ${"%" + old.url + "%"}`);
    await db.execute(sql`update ${siteSettings} set value = replace(value::text, ${old.url}, ${stored.url})::jsonb where value::text like ${"%" + old.url + "%"}`);
    await deleteFile(old.storage, old.storageKey);
    await logAudit("media.replace", "media", replaceId, { name: file.name }, user);
    return Response.json({ item: row });
  }

  const [row] = await db
    .insert(media)
    .values({
      storage: stored.storage,
      storageKey: stored.key,
      url: stored.url,
      originalName: file.name.slice(0, 200),
      mime: claimed,
      size: buf.length,
      kind: ALLOWED_TYPES[claimed].kind,
      uploadedBy: user.id,
    })
    .returning();
  await logAudit("media.upload", "media", row.id, { name: file.name, size: buf.length }, user);
  return Response.json({ item: row });
}
