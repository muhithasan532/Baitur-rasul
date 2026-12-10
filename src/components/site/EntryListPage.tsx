import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Locale } from "@/i18n/config";
import type { Dict } from "@/i18n/dictionaries";
import type { SiteSettings } from "@/server/settings";
import { listEntries, ENTRY_ROUTE_BY_TYPE, type EntryType } from "@/server/content";
import { Container, EntryCard, PageHeader } from "./Parts";
import { localePath, cn } from "@/lib/utils";

const PER_PAGE = 9;

export function titleFor(type: EntryType, dict: Dict) {
  return { program: dict.lists.programs, news: dict.lists.news, notice: dict.lists.notices, event: dict.lists.events }[type];
}

export async function EntryListPage({ type, locale, dict, settings, page, when }: { type: EntryType; locale: Locale; dict: Dict; settings: SiteSettings; page: number; when?: "upcoming" | "past" }) {
  const { items, total } = await listEntries(type, locale, { limit: PER_PAGE, offset: (page - 1) * PER_PAGE, when: type === "event" ? when ?? "upcoming" : undefined });
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const base = localePath(locale, `/${ENTRY_ROUTE_BY_TYPE[type]}`);
  const q = (p: number) => `${base}?${new URLSearchParams({ ...(type === "event" && when ? { when } : {}), ...(p > 1 ? { page: String(p) } : {}) }).toString()}`;
  const tab = (active: boolean) => cn("rounded-[3px] border px-5 py-2 text-xs font-semibold uppercase tracking-[0.12em] transition-colors", active ? "border-brand bg-brand text-brand-fg" : "border-line bg-surface hover:border-accent");
  return (
    <>
      <PageHeader title={titleFor(type, dict)} locale={locale} dict={dict} crumbs={[{ label: titleFor(type, dict) }]} />
      <Container className="py-16">
        {type === "event" && (
          <div className="mb-6 flex gap-2">
            <Link href={base} className={tab((when ?? "upcoming") === "upcoming")}>{dict.lists.upcoming}</Link>
            <Link href={`${base}?when=past`} className={tab(when === "past")}>{dict.lists.past}</Link>
          </div>
        )}
        {items.length === 0 ? (
          <p className="rounded-[4px] border border-dashed border-line bg-surface p-10 text-center text-muted">{dict.lists.none}</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((e) => <EntryCard key={e.id} e={e} locale={locale} settings={settings} dict={dict} />)}
          </div>
        )}
        {pages > 1 && (
          <nav className="mt-10 flex items-center justify-center gap-3" aria-label="Pagination">
            {page > 1 ? (
              <Link href={q(page - 1)} className="inline-flex items-center gap-1 rounded-[3px] border border-line bg-surface px-4 py-2 text-sm hover:border-accent">
                <ChevronLeft className="size-4 rtl:rotate-180" aria-hidden />{dict.common.previousPage}
              </Link>
            ) : null}
            <span className="text-sm text-muted">
              {dict.common.page} <bdi>{page}</bdi> {dict.common.of} <bdi>{pages}</bdi>
            </span>
            {page < pages ? (
              <Link href={q(page + 1)} className="inline-flex items-center gap-1 rounded-[3px] border border-line bg-surface px-4 py-2 text-sm hover:border-accent">
                {dict.common.nextPage}<ChevronRight className="size-4 rtl:rotate-180" aria-hidden />
              </Link>
            ) : null}
          </nav>
        )}
      </Container>
    </>
  );
}
