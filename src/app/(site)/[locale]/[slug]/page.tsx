import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ENTRY_ROUTES, getPublicPage } from "@/server/content";
import { SectionRenderer } from "@/components/site/Sections";
import { Container, FallbackNotice, PageHeader } from "@/components/site/Parts";
import { EntryListPage, titleFor } from "@/components/site/EntryListPage";
import { getCtx } from "@/components/site/ctx";
import { buildMetadata } from "@/lib/seo";

type P = { params: Promise<{ locale: string; slug: string }>; searchParams: Promise<{ page?: string; when?: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale: l, slug } = await params;
  const { locale, dict } = await getCtx(l);
  const type = ENTRY_ROUTES[slug];
  if (type) return buildMetadata({ locale, path: `/${slug}`, title: titleFor(type, dict) });
  const page = await getPublicPage(slug, locale);
  if (!page) return { title: dict.errors.notFoundTitle };
  return buildMetadata({
    locale,
    path: `/${slug}`,
    title: page.seoTitle || page.title,
    description: page.seoDescription || page.description,
    locales: page.availableLocales,
  });
}

export default async function SlugPage({ params, searchParams }: P) {
  const { locale: l, slug } = await params;
  const sp = await searchParams;
  const ctx = await getCtx(l);
  const type = ENTRY_ROUTES[slug];
  if (type) {
    const pageNo = Math.max(1, Number(sp.page) || 1);
    return <EntryListPage type={type} locale={ctx.locale} dict={ctx.dict} settings={ctx.settings} page={pageNo} when={sp.when === "past" ? "past" : "upcoming"} />;
  }
  if (slug === "home") notFound();
  const page = await getPublicPage(slug, ctx.locale);
  if (!page) notFound();
  return (
    <>
      <PageHeader title={page.title} description={page.description} locale={ctx.locale} dict={ctx.dict} crumbs={[{ label: page.title }]} />
      {page.isFallback && (
        <Container className="pt-6">
          <FallbackNotice resolved={page.locale} dict={ctx.dict} />
        </Container>
      )}
      <SectionRenderer sections={page.sections} ctx={ctx} />
    </>
  );
}
