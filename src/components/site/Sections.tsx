import Link from "next/link";
import { ChevronRight, Download, FileText } from "lucide-react";
import { t3, type Locale } from "@/i18n/config";
import type { Dict } from "@/i18n/dictionaries";
import type { SiteSettings } from "@/server/settings";
import { ENTRY_ROUTE_BY_TYPE, getDocuments, getGallery, listEntries, type PublicSection } from "@/server/content";
import { RichText } from "@/components/RichText";
import { Ltr, LocalDate } from "@/components/LocalDate";
import { GalleryGrid } from "./GalleryGrid";
import { Container, EntryCard, MapBlock, SectionHead, ViewAll } from "./Parts";
import { localePath, str, cn } from "@/lib/utils";

type Ctx = { locale: Locale; dict: Dict; settings: SiteSettings };
type Item = Record<string, unknown>;

const items = (c: Record<string, unknown>): Item[] => (Array.isArray(c.items) ? (c.items as Item[]) : []);
const num = (v: unknown, d: number) => (typeof v === "number" && v > 0 ? v : d);

function Btn({ href, label, variant, locale }: { href: string; label: string; variant: "primary" | "ghost" | "light"; locale: Locale }) {
  if (!label || !href) return null;
  const cls = {
    primary: "bg-white text-[#0b3a2a] shadow-lg shadow-black/20 hover:bg-[#fdf3d8]",
    ghost: "border border-white/50 bg-white/5 text-white backdrop-blur-sm hover:border-white hover:bg-white/15",
    light: "bg-accent text-[#2b1f07] hover:bg-[#d4ac5c]",
  }[variant];
  return (
    <Link
      href={localePath(locale, href)}
      className={cn(
        "inline-flex items-center justify-center rounded-full px-7 py-3 text-sm font-bold transition-colors",
        cls,
      )}
    >
      {label}
    </Link>
  );
}

function ArrowLink({ href, label, className }: { href: string; label: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center gap-2 border-b border-accent/60 pb-1 text-sm font-bold text-brand transition-colors hover:border-brand",
        className,
      )}
    >
      {label}
      <ChevronRight className="size-4 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden />
    </Link>
  );
}

async function Section({ s, ctx }: { s: PublicSection; ctx: Ctx }) {
  const { locale, dict, settings } = ctx;
  const c = s.content;
  const cfg = s.config;
  const heading = str(c.heading);
  const sub = str(c.subheading);

  switch (s.type) {
    case "hero": {
      const image = str(cfg.image);
      return (
        <section className="relative isolate w-full overflow-hidden bg-[#062418] text-white">
          {image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt={str(c.imageAlt)} width={1600} height={900} fetchPriority="high" className="absolute inset-0 -z-20 size-full object-cover object-[50%_45%]" />
          )}
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#062418]/95 via-[#0a3d2e]/75 to-[#0a3d2e]/35" />
          <div className="scrim-b absolute inset-0 -z-10 opacity-80" />
          <Container className="relative flex min-h-[440px] flex-col justify-end pb-12 pt-24 sm:min-h-[560px] sm:pb-20 lg:min-h-[600px]">
            <div className="max-w-3xl">
              {str(c.eyebrow) && <p className="text-xs font-semibold text-[#efd39b]">{str(c.eyebrow)}</p>}
              <h1 className="h-display mt-4 max-w-3xl text-balance text-[2.15rem] font-bold leading-[1.2] text-white sm:text-[3rem] lg:text-[3.6rem]">
                {heading}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">{str(c.subheading)}</p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Btn href={str(c.primaryHref)} label={str(c.primaryLabel)} variant="primary" locale={locale} />
                <Btn href={str(c.secondaryHref)} label={str(c.secondaryLabel)} variant="ghost" locale={locale} />
              </div>
            </div>
            {image.startsWith("/demo/") && (
              <span className="absolute bottom-4 end-5 rounded-full border border-white/25 bg-black/25 px-3 py-1 text-[10px] text-white/75 backdrop-blur-sm">
                {dict.common.demoImage}
              </span>
            )}
          </Container>
        </section>
      );
    }

    case "intro":
      return (
        <section className="pb-8 pt-12 sm:pb-10 sm:pt-16">
          <Container>
            <div className="grid gap-7 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14">
              <div className="lg:border-e lg:border-line lg:pe-14">
                <h2 className="h-display text-[1.9rem] font-bold leading-tight sm:text-[2.4rem]">{heading}</h2>
                {str(c.readMoreLabel) && (
                  <ArrowLink
                    href={localePath(locale, str(c.readMoreHref) || "/about")}
                    label={str(c.readMoreLabel)}
                    className="mt-6"
                  />
                )}
              </div>
              <div className="prose-br max-w-none text-[1rem] leading-[1.95] text-fg/85 [&>p:first-of-type]:text-[1.1rem] [&>p:first-of-type]:leading-[1.9] [&>p:first-of-type]:text-fg">
                <RichText text={str(c.body)} />
              </div>
            </div>
          </Container>
        </section>
      );

    case "stats":
      return (
        <section className="pb-4 pt-4 sm:pb-6 sm:pt-6">
          <Container>
            <dl className="grid grid-cols-2 gap-x-8 gap-y-8 sm:grid-cols-4">
              {items(c).map((it, i) => (
                <div key={i} className="border-t border-line pt-4">
                  <dd className="font-display text-[2.1rem] font-bold leading-none text-brand sm:text-[2.6rem]">
                    <bdi>{str(it.value)}</bdi>
                  </dd>
                  <dt className="mt-2 text-sm font-semibold text-fg">{str(it.label)}</dt>
                  {str(it.note) && <p className="mt-0.5 text-xs text-muted">{str(it.note)}</p>}
                </div>
              ))}
            </dl>
          </Container>
        </section>
      );

    case "programs": {
      const { items: list } = await listEntries("program", locale, { limit: num(cfg.limit, 6) });
      if (!list.length) return null;
      return (
        <section className="py-12 sm:py-16">
          <Container>
            <SectionHead heading={heading} sub={sub} action={str(c.viewAllLabel) ? <ViewAll href={localePath(locale, "/programs")} label={str(c.viewAllLabel)} /> : null} />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((e) => <EntryCard key={e.id} e={e} locale={locale} settings={settings} dict={dict} />)}
            </div>
          </Container>
        </section>
      );
    }

    case "features":
      return (
        <section className="py-12 sm:py-16">
          <Container>
            <SectionHead heading={heading} sub={sub} />
            <ul>
              {items(c).map((it, i) => (
                <li
                  key={i}
                  className="group grid gap-2.5 border-t border-line py-6 sm:grid-cols-[3.5rem_1fr] sm:gap-6 sm:py-7 lg:grid-cols-[3.5rem_1fr_1.15fr] lg:items-baseline"
                >
                  <span className="font-display text-sm font-bold tracking-[0.16em] text-accent-strong">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="font-display text-xl font-bold leading-snug transition-colors group-hover:text-brand sm:text-[1.35rem]">{str(it.title)}</h3>
                  <p className="text-[0.98rem] leading-relaxed text-muted">{str(it.text)}</p>
                </li>
              ))}
            </ul>
            <div className="border-t border-line" aria-hidden />
          </Container>
        </section>
      );

    case "news": {
      const src = str(cfg.source) || "both";
      const limit = num(cfg.limit, 4);
      const [n, no] = await Promise.all([
        src === "notice" ? { items: [], total: 0 } : listEntries("news", locale, { limit }),
        src === "news" ? { items: [], total: 0 } : listEntries("notice", locale, { limit }),
      ]);
      const list = [...n.items, ...no.items].sort((a, b) => +b.publishedAt - +a.publishedAt).slice(0, limit);
      return (
        <section className="bg-surface-2/50 py-12 sm:py-16">
          <Container>
            <div className="grid gap-8 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] lg:gap-14">
              <div>
                <h2 className="h-display text-[1.8rem] font-bold leading-tight sm:text-[2.2rem]">{heading}</h2>
                {sub && <p className="mt-3 max-w-sm text-[0.98rem] leading-relaxed text-muted">{sub}</p>}
                {str(c.viewAllLabel) && (
                  <ArrowLink
                    href={localePath(locale, src === "news" ? "/news" : "/notices")}
                    label={str(c.viewAllLabel)}
                    className="mt-6"
                  />
                )}
              </div>
              <div>
                {list.length === 0 ? (
                  <p className="text-muted">{dict.lists.none}</p>
                ) : (
                  <ul className="divide-y divide-line border-y border-line">
                    {list.map((e) => {
                      const href = localePath(locale, `/${ENTRY_ROUTE_BY_TYPE[e.type]}/${e.slug}`);
                      const date = e.type === "event" && e.startsAt ? e.startsAt : e.publishedAt;
                      const typeLabel = { program: dict.lists.programs, news: dict.lists.news, notice: dict.lists.notices, event: dict.lists.events }[e.type];
                      return (
                        <li key={e.id}>
                          <Link
                            href={href}
                            className="group flex flex-col gap-1.5 py-5 sm:flex-row sm:items-start sm:justify-between sm:gap-8"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                                <span className="text-accent-strong">{typeLabel}</span>
                                <span aria-hidden className="opacity-40">/</span>
                                <LocalDate value={date} locale={locale} settings={settings.datetime} />
                              </div>
                              <h3 className="mt-1.5 font-display text-lg font-bold leading-snug transition-colors group-hover:text-brand sm:text-xl">{e.title}</h3>
                              {e.summary && <p className="mt-1 line-clamp-2 max-w-2xl text-sm leading-relaxed text-muted">{e.summary}</p>}
                            </div>
                            <span className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-brand sm:pt-1">
                              {dict.common.readMore}
                              <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden />
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </Container>
        </section>
      );
    }

    case "events": {
      const { items: list } = await listEntries("event", locale, { limit: num(cfg.limit, 3) });
      if (!list.length) return null;
      return (
        <section className="py-12 sm:py-16">
          <Container>
            <SectionHead heading={heading} sub={sub} action={str(c.viewAllLabel) ? <ViewAll href={localePath(locale, "/events")} label={str(c.viewAllLabel)} /> : null} />
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((e) => <EntryCard key={e.id} e={e} locale={locale} settings={settings} dict={dict} />)}
            </div>
          </Container>
        </section>
      );
    }

    case "gallery": {
      const g = await getGallery(locale, num(cfg.limit, 6));
      if (!g.images.length) return null;
      return (
        <section className="py-12 sm:py-16">
          <Container>
            <SectionHead heading={heading} sub={sub} action={str(c.viewAllLabel) ? <ViewAll href={localePath(locale, "/gallery")} label={str(c.viewAllLabel)} /> : null} />
            <GalleryGrid images={g.images} categories={g.categories} filterable={false} />
          </Container>
        </section>
      );
    }

    case "documents": {
      const docs = await getDocuments(locale, num(cfg.limit, 10));
      if (!docs.length) return null;
      return (
        <section className="py-10">
          <Container>
            <SectionHead heading={heading} sub={sub} />
            <DocumentList docs={docs} dict={dict} />
          </Container>
        </section>
      );
    }

    case "cta":
      return (
        <section className="bg-[#0a3527] py-12 text-white sm:py-16">
          <Container>
            <div className="grid gap-7 lg:grid-cols-[1.4fr_1fr] lg:items-center lg:gap-12">
              <div>
                <h2 className="h-display max-w-2xl text-[1.7rem] font-bold leading-snug sm:text-[2.2rem]">{heading}</h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">{str(c.body)}</p>
              </div>
              <div className="flex flex-wrap gap-3 lg:justify-end">
                <Btn href={str(c.buttonHref)} label={str(c.buttonLabel)} variant="primary" locale={locale} />
                <Btn href={str(c.secondaryHref)} label={str(c.secondaryLabel)} variant="ghost" locale={locale} />
              </div>
            </div>
          </Container>
        </section>
      );

    case "location": {
      const phone = settings.contact.phone;
      const email = settings.contact.email;
      const address = t3(settings.contact.address, locale);
      return (
        <section className="border-t border-line py-12 sm:py-16">
          <Container>
            <div className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-start lg:gap-14">
              <div>
                <h2 className="h-display text-[1.7rem] font-bold leading-tight sm:text-[2.1rem]">{heading}</h2>
                {str(c.body) && <p className="mt-3 text-[0.98rem] leading-relaxed text-muted">{str(c.body)}</p>}
                <dl className="mt-7 space-y-4 text-sm">
                  {address && (
                    <div className="flex gap-3">
                      <dt className="w-20 shrink-0 pt-0.5 text-xs font-semibold uppercase tracking-[0.12em] text-muted">{dict.contact.address}</dt>
                      <dd className="font-medium leading-relaxed">{address}</dd>
                    </div>
                  )}
                  {phone && (
                    <div className="flex gap-3">
                      <dt className="w-20 shrink-0 pt-0.5 text-xs font-semibold uppercase tracking-[0.12em] text-muted">{dict.contact.phone}</dt>
                      <dd className="font-semibold"><a href={`tel:${phone}`} className="hover:text-brand"><Ltr>{phone}</Ltr></a></dd>
                    </div>
                  )}
                  {email && (
                    <div className="flex gap-3">
                      <dt className="w-20 shrink-0 pt-0.5 text-xs font-semibold uppercase tracking-[0.12em] text-muted">{dict.contact.email}</dt>
                      <dd className="break-all font-semibold"><a href={`mailto:${email}`} className="hover:text-brand"><Ltr>{email}</Ltr></a></dd>
                    </div>
                  )}
                </dl>
              </div>
              <MapBlock settings={settings} locale={locale} className="h-72 border-line sm:h-96 lg:h-[22rem]" />
            </div>
          </Container>
        </section>
      );
    }

    case "richtext":
      return (
        <section className="py-10 sm:py-12">
          <Container>
            {heading && <SectionHead heading={heading} />}
            <RichText text={str(c.body)} wide={cfg.width === "wide"} />
          </Container>
        </section>
      );

    default:
      return null;
  }
}

export function DocumentList({ docs, dict }: { docs: { id: number; title: string; description: string; url: string }[]; dict: Dict }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {docs.map((d) => (
        <li key={d.id} className="flex items-center gap-4 rounded-2xl border border-line bg-surface/90 p-4 shadow-card transition-colors hover:border-accent">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><FileText className="size-5" aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold leading-snug">{d.title}</p>
            {d.description && <p className="text-sm text-muted">{d.description}</p>}
          </div>
          <a href={d.url} target="_blank" rel="noopener noreferrer" download className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand px-4 py-2 text-xs font-bold text-brand-fg hover:brightness-110">
            <Download className="size-4" aria-hidden />
            {dict.common.download}
          </a>
        </li>
      ))}
    </ul>
  );
}

export async function SectionRenderer({ sections, ctx }: { sections: PublicSection[]; ctx: Ctx }) {
  return (
    <>
      {await Promise.all(sections.map((s) => <Section key={s.id} s={s} ctx={ctx} />))}
    </>
  );
}

export { LocalDate };
