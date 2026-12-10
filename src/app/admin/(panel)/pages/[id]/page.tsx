import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { pages, pageSections, pageTranslations, sectionTranslations } from "@/db/schema";
import { requireUser } from "@/server/auth";
import { LOCALES, type Locale } from "@/i18n/config";
import { PageTitle } from "@/components/admin/ui";
import { PageBuilder, type PageForm } from "@/components/admin/PageBuilder";

export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("pages.manage");
  const { id } = await params;
  const pid = Number(id);
  if (!Number.isInteger(pid)) notFound();
  const [page] = await db.select().from(pages).where(eq(pages.id, pid)).limit(1);
  if (!page) notFound();
  const trs = await db.select().from(pageTranslations).where(eq(pageTranslations.pageId, pid));
  const secs = await db.select().from(pageSections).where(eq(pageSections.pageId, pid)).orderBy(asc(pageSections.sortOrder), asc(pageSections.id));
  const secTr = secs.length ? await db.select().from(sectionTranslations) : [];
  const translations = Object.fromEntries(
    LOCALES.map((l) => {
      const t = trs.find((x) => x.locale === l);
      return [l, { title: t?.title ?? "", description: t?.description ?? "", seoTitle: t?.seoTitle ?? "", seoDescription: t?.seoDescription ?? "", status: t?.status ?? "not_translated" }];
    }),
  ) as PageForm["translations"];
  const initial: PageForm = {
    id: page.id,
    slug: page.slug,
    status: page.status as "draft" | "published",
    translations,
    sections: secs.map((s) => ({
      id: s.id,
      type: s.type,
      enabled: s.enabled,
      config: s.config,
      content: Object.fromEntries(LOCALES.map((l: Locale) => [l, secTr.find((t) => t.sectionId === s.id && t.locale === l)?.content ?? {}])) as PageForm["sections"][number]["content"],
    })),
  };
  return (
    <>
      <PageTitle title={translations.bn.title || translations.en.title || page.slug} sub={`/${page.slug === "home" ? "" : page.slug}`} />
      <PageBuilder initial={initial} />
    </>
  );
}
