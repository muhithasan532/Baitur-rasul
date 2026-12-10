import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublicPage } from "@/server/content";
import { SectionRenderer } from "@/components/site/Sections";
import { FallbackNotice, Container } from "@/components/site/Parts";
import { getCtx } from "@/components/site/ctx";
import { buildMetadata } from "@/lib/seo";
import { siteUrl } from "@/lib/utils";
import { t3 } from "@/i18n/config";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale: l } = await params;
  const { locale, settings } = await getCtx(l);
  const page = await getPublicPage("home", locale);
  return buildMetadata({
    locale,
    path: "",
    title: page?.seoTitle || t3(settings.site.name, locale),
    description: page?.seoDescription || page?.description,
    image: settings.site.ogImage,
    locales: page?.availableLocales,
  });
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: l } = await params;
  const ctx = await getCtx(l);
  const page = await getPublicPage("home", ctx.locale);
  if (!page) notFound();
  const { settings, locale } = ctx;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "EducationalOrganization",
    name: t3(settings.site.name, locale),
    url: `${siteUrl()}/${locale}`,
    logo: `${siteUrl()}${settings.site.logoUrl}`,
    telephone: settings.contact.phone,
    email: settings.contact.email,
    foundingDate: "2008",
    address: { "@type": "PostalAddress", streetAddress: t3(settings.contact.address, locale), addressLocality: "Dhaka", postalCode: "1205", addressCountry: "BD" },
    ...(settings.map.lat !== null && settings.map.lng !== null ? { geo: { "@type": "GeoCoordinates", latitude: settings.map.lat, longitude: settings.map.lng } } : {}),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      {page.isFallback && (
        <Container className="pt-4">
          <FallbackNotice resolved={page.locale} dict={ctx.dict} />
        </Container>
      )}
      <SectionRenderer sections={page.sections} ctx={ctx} />
    </>
  );
}
