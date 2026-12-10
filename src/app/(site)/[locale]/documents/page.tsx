import type { Metadata } from "next";
import { getDocuments } from "@/server/content";
import { Container, PageHeader } from "@/components/site/Parts";
import { DocumentList } from "@/components/site/Sections";
import { getCtx } from "@/components/site/ctx";
import { buildMetadata } from "@/lib/seo";

type P = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale: l } = await params;
  const { locale, dict } = await getCtx(l);
  return buildMetadata({ locale, path: "/documents", title: dict.lists.documents });
}

export default async function DocumentsPage({ params }: P) {
  const { locale: l } = await params;
  const { locale, dict } = await getCtx(l);
  const docs = await getDocuments(locale);
  return (
    <>
      <PageHeader title={dict.lists.documents} locale={locale} dict={dict} crumbs={[{ label: dict.lists.documents }]} />
      <Container className="py-12">
        {docs.length ? <DocumentList docs={docs} dict={dict} /> : <p className="text-muted">{dict.lists.none}</p>}
      </Container>
    </>
  );
}
