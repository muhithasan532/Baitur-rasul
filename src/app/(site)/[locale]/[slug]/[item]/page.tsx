import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarDays, ChevronLeft, MapPin } from "lucide-react";
import { ENTRY_ROUTES, getEntry } from "@/server/content";
import { Container, FallbackNotice, PageHeader } from "@/components/site/Parts";
import { titleFor } from "@/components/site/EntryListPage";
import { RichText } from "@/components/RichText";
import { LocalDate } from "@/components/LocalDate";
import { getCtx } from "@/components/site/ctx";
import { buildMetadata } from "@/lib/seo";
import { localePath } from "@/lib/utils";

type P = { params: Promise<{ locale: string; slug: string; item: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale: l, slug, item } = await params;
  const { locale } = await getCtx(l);
  const type = ENTRY_ROUTES[slug];
  const e = type ? await getEntry(type, decodeURIComponent(item), locale) : null;
  if (!e) return {};
  return buildMetadata({
    locale,
    path: `/${slug}/${item}`,
    title: e.seoTitle || e.title,
    description: e.seoDescription || e.summary,
    image: e.imageUrl,
    locales: e.availableLocales,
    type: "article",
  });
}

export default async function EntryPage({ params }: P) {
  const { locale: l, slug, item } = await params;
  const { locale, dict, settings } = await getCtx(l);
  const type = ENTRY_ROUTES[slug];
  if (!type) notFound();
  const e = await getEntry(type, decodeURIComponent(item), locale);
  if (!e) notFound();
  const listTitle = titleFor(type, dict);
  const ds = settings.datetime;
  return (
    <>
      <PageHeader title={e.title} description={e.summary} locale={locale} dict={dict} crumbs={[{ label: listTitle, href: localePath(locale, `/${slug}`) }, { label: e.title }]} />
      <Container className="py-12">
        <article className="mx-auto max-w-3xl">
          {e.isFallback && <FallbackNotice resolved={e.locale} dict={dict} />}
          <div className="mb-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
            {type !== "program" && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="size-4" aria-hidden />
                {dict.common.publishedOn}: <LocalDate value={e.publishedAt} locale={locale} settings={ds} />
              </span>
            )}
            {type === "event" && e.startsAt && (
              <span className="inline-flex items-center gap-1.5 font-medium text-fg">
                <CalendarDays className="size-4 text-brand" aria-hidden />
                {dict.lists.when}: <LocalDate value={e.startsAt} locale={locale} settings={ds} time />
                {e.endsAt && <> – <LocalDate value={e.endsAt} locale={locale} settings={ds} time /></>}
              </span>
            )}
            {type === "event" && e.location && (
              <span className="inline-flex items-center gap-1.5 font-medium text-fg">
                <MapPin className="size-4 text-brand" aria-hidden />
                {dict.lists.where}: {e.location}
              </span>
            )}
          </div>
          {e.imageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={e.imageUrl} alt="" width={960} height={540} className="mb-8 aspect-[16/9] w-full rounded-2xl object-cover" />
          )}
          <RichText text={e.body} />
          <p className="mt-6 text-xs text-muted">{dict.common.hijriNote}</p>
          <Link href={localePath(locale, `/${slug}`)} className="mt-8 inline-flex items-center gap-1 text-sm font-semibold text-brand">
            <ChevronLeft className="size-4 rtl:rotate-180" aria-hidden /> {listTitle}
          </Link>
        </article>
      </Container>
    </>
  );
}
