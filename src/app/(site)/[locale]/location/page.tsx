import type { Metadata } from "next";
import { t3 } from "@/i18n/config";
import { Container, MapBlock, PageHeader } from "@/components/site/Parts";
import { RichText } from "@/components/RichText";
import { getCtx } from "@/components/site/ctx";
import { buildMetadata } from "@/lib/seo";

type P = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale: l } = await params;
  const { locale, dict } = await getCtx(l);
  return buildMetadata({ locale, path: "/location", title: dict.location.title });
}

export default async function LocationPage({ params }: P) {
  const { locale: l } = await params;
  const { locale, dict, settings } = await getCtx(l);
  return (
    <>
      <PageHeader title={dict.location.title} description={t3(settings.contact.address, locale)} locale={locale} dict={dict} crumbs={[{ label: dict.location.title }]} />
      <Container className="grid gap-10 py-12 lg:grid-cols-[1.4fr_1fr]">
        <MapBlock settings={settings} locale={locale} dict={dict} />
        <div>
          <h2 className="mb-2 text-2xl font-bold">{dict.contact.howTo}</h2>
          <RichText text={t3(settings.contact.directions, locale)} />
        </div>
      </Container>
    </>
  );
}
