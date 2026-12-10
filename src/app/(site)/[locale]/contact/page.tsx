import type { Metadata } from "next";
import { t3 } from "@/i18n/config";
import { Container, ContactList, MapBlock, PageHeader } from "@/components/site/Parts";
import { RichText } from "@/components/RichText";
import { getCtx } from "@/components/site/ctx";
import { buildMetadata } from "@/lib/seo";

type P = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale: l } = await params;
  const { locale, dict } = await getCtx(l);
  return buildMetadata({ locale, path: "/contact", title: dict.contact.title });
}

export default async function ContactPage({ params }: P) {
  const { locale: l } = await params;
  const { locale, dict, settings } = await getCtx(l);
  const head = t3(settings.contact.head, locale);
  return (
    <>
      <PageHeader title={dict.contact.title} locale={locale} dict={dict} crumbs={[{ label: dict.contact.title }]} />
      <Container className="grid gap-12 py-16 lg:grid-cols-2">
        <div className="space-y-8">
          <div className="rounded-[4px] border border-line bg-surface p-7 shadow-card">
            <ContactList settings={settings} locale={locale} dict={dict} />
            {head && (
              <p className="mt-6 border-t border-line pt-4 text-sm">
                <span className="text-muted">{dict.contact.head}: </span>
                <strong>{head}</strong>
              </p>
            )}
          </div>
          <div>
            <h2 className="mb-2 text-2xl font-bold">{dict.contact.howTo}</h2>
            <RichText text={t3(settings.contact.directions, locale).replace(/\n\n/g, "\n\n")} />
          </div>
        </div>
        <MapBlock settings={settings} locale={locale} dict={dict} />
      </Container>
    </>
  );
}
