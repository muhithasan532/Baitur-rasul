import { asc } from "drizzle-orm";
import { db } from "@/db";
import { documents } from "@/db/schema";
import { requireUser } from "@/server/auth";
import { PageTitle } from "@/components/admin/ui";
import { DocumentsEditor } from "@/components/admin/ListEditors";

export default async function DocumentsAdmin() {
  await requireUser("content.manage");
  const rows = await db.select().from(documents).orderBy(asc(documents.sortOrder), asc(documents.id));
  return (
    <>
      <PageTitle title="Documents & downloads" sub="Files shown on the Downloads page and in “Documents” sections. Upload PDFs in the media library or pick from it." />
      <DocumentsEditor docs={rows.map((d) => ({ id: d.id, title: d.title, description: d.description, url: d.url, category: d.category, isActive: d.isActive, sortOrder: d.sortOrder }))} />
    </>
  );
}
