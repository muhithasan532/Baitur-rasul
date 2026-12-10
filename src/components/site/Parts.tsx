import Link from "next/link";
import { CalendarDays, ChevronRight, MapPin, Mail, Phone, MessageCircle } from "lucide-react";
import type { ReactNode } from "react";
import { LOCALE_META, type Locale } from "@/i18n/config";
import type { Dict } from "@/i18n/dictionaries";
import type { SiteSettings } from "@/server/settings";
import { ENTRY_ROUTE_BY_TYPE, type PublicEntry } from "@/server/content";
import { LocalDate, Ltr } from "@/components/LocalDate";
import { localePath, cn } from "@/lib/utils";
import { t3 } from "@/i18n/config";

export const Container = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn("mx-auto w-full max-w-7xl px-4 sm:px-6", className)}>{children}</div>
);

export function SectionHead({ heading, sub, action }: { heading?: string; sub?: string; action?: ReactNode }) {
  if (!heading && !sub) return null;
  return (
    <div className="mb-9 flex flex-wrap items-end justify-between gap-5 sm:mb-11">
      <div className="max-w-2xl">
        {heading && <h2 className="h-display text-[1.75rem] font-bold leading-tight sm:text-[2.3rem]">{heading}</h2>}
        {sub && <p className="mt-3 max-w-xl text-[0.98rem] leading-relaxed text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function ViewAll({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="group inline-flex shrink-0 items-center gap-2 border-b border-accent/60 pb-1 text-sm font-bold text-brand transition-colors hover:border-brand"
    >
      {label}
      <ChevronRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden />
    </Link>
  );
}

export function PageHeader({ title, description, crumbs, locale, dict }: { title: string; description?: string; crumbs?: { label: string; href?: string }[]; locale: Locale; dict: Dict }) {
  return (
    <div className="relative overflow-hidden border-b-2 border-accent/50 bg-[#08301f] text-white dark:bg-[#08201a]">
      <div className="absolute inset-0 bg-gradient-to-r from-[#062418]/95 via-[#08301f]/80 to-[#08301f]/40" aria-hidden />
      <Container className="relative py-12 sm:py-16">
        <nav aria-label={dict.common.breadcrumb} className="mb-5 text-xs uppercase tracking-[0.12em] text-white/70">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href={localePath(locale, "/")} className="hover:underline">
                {dict.common.home}
              </Link>
            </li>
            {crumbs?.map((c, i) => (
              <li key={i} className="flex items-center gap-1.5">
                <ChevronRight className="size-3.5 rtl:rotate-180" aria-hidden />
                {c.href ? (
                  <Link href={c.href} className="hover:underline">
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current="page" className="line-clamp-1">{c.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <h1 className="h-display max-w-3xl text-[2rem] font-bold sm:text-[2.75rem]">{title}</h1>
        {description && <p className="mt-4 max-w-2xl text-white/85">{description}</p>}
      </Container>
    </div>
  );
}

export function FallbackNotice({ resolved, dict }: { resolved: Locale; dict: Dict }) {
  return (
    <div role="note" className="mb-6 rounded-lg border border-accent/40 bg-accent/10 px-4 py-2.5 text-sm">
      {dict.common.fallbackNotice.replace("{lang}", LOCALE_META[resolved].name)}
    </div>
  );
}

export function EntryCard({ e, locale, settings, dict, showType }: { e: PublicEntry; locale: Locale; settings: SiteSettings; dict: Dict; showType?: boolean }) {
  const href = localePath(locale, `/${ENTRY_ROUTE_BY_TYPE[e.type]}/${e.slug}`);
  const date = e.type === "event" && e.startsAt ? e.startsAt : e.publishedAt;
  const typeLabel = { program: dict.lists.programs, news: dict.lists.news, notice: dict.lists.notices, event: dict.lists.events }[e.type];
  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-card transition-all duration-300 hover:-translate-y-1.5 hover:border-accent/60">
      {e.imageUrl && (
        <Link href={href} tabIndex={-1} aria-hidden className="relative block aspect-[16/10] overflow-hidden bg-surface-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={e.imageUrl} alt="" loading="lazy" decoding="async" width={640} height={480} className="size-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.05]" />
          {showType && (
            <span className="absolute start-3 top-3 rounded-full bg-surface/95 px-3 py-1 text-[10px] font-bold text-brand shadow-sm dark:bg-[#0b241a]/95 dark:text-white">
              {typeLabel}
            </span>
          )}
        </Link>
      )}
      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center gap-3 text-[11px] uppercase tracking-[0.14em] text-muted">
          {showType && !e.imageUrl && <span className="font-semibold text-accent-strong">{typeLabel}</span>}
          {e.type !== "program" && (
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="size-3.5 text-accent" aria-hidden />
              <LocalDate value={date} locale={locale} settings={settings.datetime} />
            </span>
          )}
        </div>
        <h3 className="mt-2 font-display text-xl font-bold leading-snug">
          <Link href={href} className="transition-colors hover:text-brand">{e.title}</Link>
        </h3>
        {e.summary && <p className="mt-2.5 line-clamp-3 text-sm text-muted">{e.summary}</p>}
        <Link href={href} className="mt-auto inline-flex items-center gap-1.5 pt-5 text-sm font-bold text-brand transition-colors hover:text-accent-strong">
          {dict.common.readMore}
          <ChevronRight className="size-4 rtl:rotate-180" aria-hidden />
        </Link>
      </div>
    </article>
  );
}

export function mapLinks(settings: SiteSettings, locale: Locale) {
  const { lat, lng } = settings.map;
  const address = t3(settings.contact.address, locale) || t3(settings.contact.address, "bn");
  const has = lat !== null && lng !== null;
  return {
    has,
    address,
    google: has
      ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
    directions: has
      ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
      : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`,
    osm: has
      ? `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=${settings.map.zoom}/${lat}/${lng}`
      : `https://www.openstreetmap.org/search?query=${encodeURIComponent(address)}`,
  };
}

export function MapBlock({ settings, locale, className, flush }: { settings: SiteSettings; locale: Locale; dict?: Dict; className?: string; flush?: boolean }) {
  const { lat, lng } = settings.map;
  const address = t3(settings.contact.address, locale) || t3(settings.contact.address, "bn");
  const label = t3(settings.map.label, locale) || t3(settings.site.name, locale);
  const has = lat !== null && lng !== null;
  const zoom = settings.map.zoom || 16;
  // With coordinates we use OpenStreetMap: it needs no API key and shows a pin. Without coordinates we fall back to a Google Maps address search.
  const src = has
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.006},${lat - 0.004},${lng + 0.006},${lat + 0.004}&layer=mapnik&marker=${lat},${lng}`
    : `https://maps.google.com/maps?q=${encodeURIComponent(address)}&z=${zoom}&hl=${locale}&output=embed`;
  return (
    <div
      className={cn(
        "w-full overflow-hidden bg-surface-2",
        flush ? "h-72 sm:h-80 lg:h-full" : "h-80 rounded-2xl border border-line sm:h-96",
        className,
      )}
    >
      <iframe
        src={src}
        title={label}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
        className="block size-full border-0"
      />
    </div>
  );
}

export function ContactList({ settings, locale, dict, className }: { settings: SiteSettings; locale: Locale; dict: Dict; className?: string }) {
  const c = settings.contact;
  const item = (icon: ReactNode, label: string, body: ReactNode) => (
    <li className="flex gap-3">
      <span className="mt-1 grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">{icon}</span>
      <div>
        <div className="text-xs font-medium uppercase tracking-wide text-muted">{label}</div>
        <div className="font-medium">{body}</div>
      </div>
    </li>
  );
  return (
    <ul className={cn("space-y-4", className)}>
      {item(<MapPin className="size-4" />, dict.contact.address, t3(c.address, locale))}
      {c.phone && item(<Phone className="size-4" />, dict.contact.phone, (
        <span className="flex flex-wrap gap-x-4">
          <a href={`tel:${c.phone}`}><Ltr>{c.phone}</Ltr></a>
          {c.phone2 && <a href={`tel:${c.phone2}`}><Ltr>{c.phone2}</Ltr></a>}
        </span>
      ))}
      {c.whatsapp && item(<MessageCircle className="size-4" />, dict.contact.whatsapp, <a href={`https://wa.me/${c.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer"><Ltr>{c.phone || c.whatsapp}</Ltr></a>)}
      {c.email && item(<Mail className="size-4" />, dict.contact.email, <a href={`mailto:${c.email}`}><Ltr>{c.email}</Ltr></a>)}
    </ul>
  );
}
