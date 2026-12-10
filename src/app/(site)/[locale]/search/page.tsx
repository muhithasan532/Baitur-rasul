import type { Metadata } from "next";
import Link from "next/link";
import { searchContent } from "@/server/content";
import { Container, PageHeader } from "@/components/site/Parts";
import { getCtx } from "@/components/site/ctx";
import { localePath } from "@/lib/utils";

type P = { params: Promise<{ locale: string }>; searchParams: Promise<{ q?: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { locale: l } = await params;
  const { dict } = await getCtx(l);
  return { title: dict.search.title, robots: { index: false } };
}

export default async function SearchPage({ params, searchParams }: P) {
  const { locale: l } = await params;
  const { q = "" } = await searchParams;
  const { locale, dict } = await getCtx(l);
  const term = q.trim().slice(0, 100);
  const results = term ? await searchContent(term, locale) : [];
  return (
    <>
      <PageHeader title={dict.search.title} locale={locale} dict={dict} crumbs={[{ label: dict.search.title }]} />
      <Container className="py-12">
        <form action={`/${locale}/search`} method="get" role="search" className="mb-8 flex max-w-xl gap-2">
          <input name="q" defaultValue={term} type="search" placeholder={dict.common.searchPlaceholder} aria-label={dict.common.search} className="h-11 flex-1 rounded-lg border border-line bg-surface px-4" />
          <button className="rounded-lg bg-brand px-5 font-semibold text-brand-fg">{dict.common.search}</button>
        </form>
        {!term ? (
          <p className="text-muted">{dict.search.empty}</p>
        ) : results.length === 0 ? (
          <p className="text-muted">{dict.common.noResults}</p>
        ) : (
          <>
            <p className="mb-4 text-sm text-muted">
              <bdi>{results.length}</bdi> {dict.search.results} “<bdi>{term}</bdi>”
            </p>
            <ul className="space-y-3">
              {results.map((r, i) => (
                <li key={i} className="rounded-2xl border border-line bg-surface p-5">
                  <Link href={localePath(locale, r.path || "/")} className="text-lg font-bold text-brand hover:underline">{r.title}</Link>
                  {r.summary && <p className="mt-1 line-clamp-2 text-sm text-muted">{r.summary}</p>}
                </li>
              ))}
            </ul>
          </>
        )}
      </Container>
    </>
  );
}
