import { asc } from "drizzle-orm";
import { db } from "@/db";
import { galleryCategories, galleryImages } from "@/db/schema";
import { requireUser } from "@/server/auth";
import { PageTitle } from "@/components/admin/ui";
import { GalleryEditor } from "@/components/admin/ListEditors";

export default async function GalleryAdmin() {
  await requireUser("content.manage");
  const cats = await db.select().from(galleryCategories).orderBy(asc(galleryCategories.sortOrder));
  const imgs = await db.select().from(galleryImages).orderBy(asc(galleryImages.sortOrder), asc(galleryImages.id));
  return (
    <>
      <PageTitle title="Gallery" sub="Demo photographs are flagged and show a “Demo image” badge. Replace them with real institutional photographs and untick “Demo”." />
      <GalleryEditor
        cats={cats.map((c) => ({ id: c.id, slug: c.slug, title: c.title, sortOrder: c.sortOrder }))}
        images={imgs.map((i) => ({ id: i.id, categoryId: i.categoryId, url: i.url, alt: i.alt, caption: i.caption, isDemo: i.isDemo, sortOrder: i.sortOrder }))}
      />
    </>
  );
}
