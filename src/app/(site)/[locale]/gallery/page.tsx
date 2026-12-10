import type { Metadata } from "next";
import { getGallery } from "@/server/content";
import { Container, PageHeader } from "@/components/site/Parts";
import { GalleryGrid } from "@/components/site/GalleryGrid";
import { getCtx } from "@/components/site/ctx";
import { buildMetadata } from "@/lib/seo";

type P = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale: l } = await params;
  const { locale, dict } = await getCtx(l);
  return buildMetadata({ locale, path: "/gallery", title: dict.lists.gallery });
}

export default async function GalleryPage({ params }: P) {
  const { locale: l } = await params;
  const { locale, dict } = await getCtx(l);
  const g = await getGallery(locale);
  return (
    <>
      <PageHeader title={dict.lists.gallery} locale={locale} dict={dict} crumbs={[{ label: dict.lists.gallery }]} />
      <Container className="py-12">
        <GalleryGrid images={g.images} categories={g.categories} />
        {g.images.some((i) => i.isDemo) && <p className="mt-6 text-sm text-muted">{dict.common.demoNotice}</p>}
      </Container>
    </>
  );
}
